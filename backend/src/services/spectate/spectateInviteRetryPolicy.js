/* Purpose: Centralize UC-20 retry and SLA thresholds for invite delivery and spectator joins. */
import { SPECTATE_INVITE_ERROR_CODES } from '../../api/errors/spectateInviteErrors.js';

export const SPECTATE_INVITE_LIMITS = Object.freeze({
  acceptanceTimeoutMilliseconds: 5_000,
  deliveryTimeoutMilliseconds: 5_000,
  expiryHours: 24,
  maxFriendSelections: 20,
  maxSpectatorsPerMatch: 10,
  retryAfterSeconds: 30
});

/**
 * Create the shared retry policy for UC-20 invite delivery and join failures.
 */
export function createSpectateInviteRetryPolicy() {
  return {
    getAcceptanceTimeoutMilliseconds() {
      return SPECTATE_INVITE_LIMITS.acceptanceTimeoutMilliseconds;
    },
    getDeliveryTimeoutMilliseconds() {
      return SPECTATE_INVITE_LIMITS.deliveryTimeoutMilliseconds;
    },
    getRetryAfterSeconds(errorCode) {
      if (
        errorCode === SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED ||
        errorCode === SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED
      ) {
        return SPECTATE_INVITE_LIMITS.retryAfterSeconds;
      }

      return null;
    },
    shouldRetry(errorCode) {
      return this.getRetryAfterSeconds(errorCode) !== null;
    }
  };
}
