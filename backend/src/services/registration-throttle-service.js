/* Purpose: Enforce the quantified anti-abuse cooldown rules for registration failures. */
import { ApiError } from '../api/error-handler.js';

export const THROTTLE_POLICY = Object.freeze({
  cooldownMinutes: 15,
  maxFailures: 5,
  windowMinutes: 10
});

/**
 * Format retry guidance into a human-readable string.
 * @param {number} retryAfterSeconds
 */
export function formatRetryAfterHuman(retryAfterSeconds) {
  const minutes = Math.floor(retryAfterSeconds / 60);
  const seconds = retryAfterSeconds % 60;
  const minuteText = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  const secondText = seconds === 1 ? '1 second' : `${seconds} seconds`;

  if (minutes === 0) {
    return `Try again in ${secondText}.`;
  }

  return `Try again in ${minuteText} ${secondText}.`;
}

/**
 * Create the registration throttle service.
 * @param {{
 *   clock: { now: () => Date },
 *   metricCollector: ReturnType<import('../observability/registration-metrics.js').createRegistrationMetrics>,
 *   registrationAttemptWindowModel: ReturnType<import('../models/registration-attempt-window.js').createRegistrationAttemptWindowModel>,
 *   securityEventLogger: ReturnType<import('../observability/security-events.js').createSecurityEventLogger>
 * }} options
 */
export function createRegistrationThrottleService({
  clock,
  metricCollector,
  registrationAttemptWindowModel,
  securityEventLogger
}) {
  return {
    /**
     * Reject requests that are currently in cooldown.
     * @param {{ username: string, emailCanonical: string }} identity
     */
    assertNotThrottled(identity) {
      const now = clock.now();
      const activeCooldown = registrationAttemptWindowModel.getActiveCooldown({
        ...identity,
        now
      });

      if (!activeCooldown) {
        return;
      }

      const retryAfterSeconds = Math.max(
        0,
        Math.ceil((activeCooldown.cooldownUntil.getTime() - now.getTime()) / 1000)
      );

      throw new ApiError({
        status: 429,
        errorCode: 'throttled',
        message: 'Too many failed registration attempts. Please wait before retrying.',
        retryAfterHuman: formatRetryAfterHuman(retryAfterSeconds),
        retryAfterSeconds
      });
    },
    /**
     * Record a failed submission and, when necessary, activate the cooldown.
     * @param {{ username: string, emailCanonical: string }} identity
     * @param {string[]} categories
     */
    recordFailedAttempt(identity, categories) {
      const now = clock.now();

      registrationAttemptWindowModel.recordFailure({
        ...identity,
        failureCategory: categories[0] ?? 'validation_failed',
        now
      });

      for (const category of categories) {
        metricCollector.recordValidationFailure(category, now);
      }

      const since = new Date(now.getTime() - THROTTLE_POLICY.windowMinutes * 60000);
      const failureCount = registrationAttemptWindowModel.getRecentFailureCount({
        ...identity,
        since
      });

      if (failureCount < THROTTLE_POLICY.maxFailures) {
        return null;
      }

      const cooldownUntil = new Date(now.getTime() + THROTTLE_POLICY.cooldownMinutes * 60000);
      registrationAttemptWindowModel.setCooldown({
        ...identity,
        cooldownUntil,
        now
      });

      metricCollector.recordThrottleActivation(now);
      securityEventLogger.record({
        eventType: 'throttled',
        identityKey: `${identity.username}::${identity.emailCanonical}`,
        metadata: { categories },
        occurredAt: now.toISOString()
      });

      const retryAfterSeconds = Math.ceil((cooldownUntil.getTime() - now.getTime()) / 1000);
      return new ApiError({
        status: 429,
        errorCode: 'throttled',
        message: 'Too many failed registration attempts. Please wait before retrying.',
        retryAfterHuman: formatRetryAfterHuman(retryAfterSeconds),
        retryAfterSeconds
      });
    }
  };
}
