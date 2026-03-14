/* Purpose: Enforce repeated guest-creation failure cooldown rules and retry-after payload generation. */
import { ApiError } from '../../api/error-handler.js';
import {
  GUEST_OPERATIONAL_EVENT_TYPES
} from './guestOperationalEventService.js';

export const GUEST_CREATION_FAILURE_THRESHOLD = 3;
export const GUEST_CREATION_FAILURE_WINDOW_MILLISECONDS = 5 * 60 * 1000;
export const GUEST_CREATION_COOLDOWN_MILLISECONDS = 2 * 60 * 1000;

/**
 * Convert a future timestamp into whole retry-after seconds.
 * @param {Date} now
 * @param {string} cooldownUntil
 */
function getRetryAfterSeconds(now, cooldownUntil) {
  return Math.max(0, Math.ceil((new Date(cooldownUntil).getTime() - now.getTime()) / 1000));
}

/**
 * Create the quantified guest cooldown helper.
 * @param {{
 *   clock: { now: () => Date },
 *   guestOperationalEventService: ReturnType<import('./guestOperationalEventService.js').createGuestOperationalEventService>,
 *   guestThrottlePolicyModel: ReturnType<import('../../models/guest/guestThrottlePolicyModel.js').createGuestThrottlePolicyModel>
 * }} options
 */
export function createCooldownPolicy({
  clock,
  guestOperationalEventService,
  guestThrottlePolicyModel
}) {
  return {
    /**
     * Throw when the current identity is still in an active cooldown window.
     * @param {string} identityKey
     */
    assertCreationAllowed(identityKey) {
      const state = guestThrottlePolicyModel.findByIdentityKey(identityKey);
      if (!state?.cooldownUntil) {
        return;
      }

      const now = clock.now();
      const retryAfterSeconds = getRetryAfterSeconds(now, state.cooldownUntil);
      if (retryAfterSeconds <= 0) {
        guestThrottlePolicyModel.clear(identityKey);
        return;
      }

      throw new ApiError({
        details: {
          retryAfterSeconds
        },
        errorCode: 'GUEST_SESSION_THROTTLED',
        message: 'Guest play is temporarily unavailable. Please retry when the cooldown ends.',
        status: 429
      });
    },
    clearFailureState(identityKey) {
      guestThrottlePolicyModel.clear(identityKey);
    },
    /**
     * Record a guest-session creation failure and return a throttle error when cooldown activates.
     * @param {string} identityKey
     */
    recordCreationFailure(identityKey) {
      const now = clock.now();
      const currentState = guestThrottlePolicyModel.findByIdentityKey(identityKey);
      const withinFailureWindow =
        currentState &&
        now.getTime() - new Date(currentState.failureWindowStartAt).getTime() <
          GUEST_CREATION_FAILURE_WINDOW_MILLISECONDS;

      const failedAttemptsInWindow = withinFailureWindow
        ? currentState.failedAttemptsInWindow + 1
        : 1;
      const failureWindowStartAt = withinFailureWindow
        ? currentState.failureWindowStartAt
        : now.toISOString();
      const cooldownUntil =
        failedAttemptsInWindow >= GUEST_CREATION_FAILURE_THRESHOLD
          ? new Date(now.getTime() + GUEST_CREATION_COOLDOWN_MILLISECONDS).toISOString()
          : null;

      guestThrottlePolicyModel.save({
        cooldownUntil,
        failedAttemptsInWindow,
        failureWindowStartAt,
        identityKey,
        lastThrottleEventAt: cooldownUntil ? now.toISOString() : null
      });

      if (!cooldownUntil) {
        return null;
      }

      const retryAfterSeconds = getRetryAfterSeconds(now, cooldownUntil);
      guestOperationalEventService.record({
        eventType: GUEST_OPERATIONAL_EVENT_TYPES.COOLDOWN_TRIGGERED,
        identityKey,
        metadata: {
          failedAttemptsInWindow,
          retryAfterSeconds
        }
      });

      return new ApiError({
        details: {
          retryAfterSeconds
        },
        errorCode: 'GUEST_SESSION_THROTTLED',
        message: 'Guest play is temporarily unavailable. Please retry when the cooldown ends.',
        status: 429
      });
    }
  };
}
