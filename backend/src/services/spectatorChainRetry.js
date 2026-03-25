/* Purpose: Standardize automatic spectator-chain retry rules before requiring manual recovery. */

export const SPECTATOR_CHAIN_MAX_AUTOMATIC_RETRIES = 3;

/**
 * Create spectator-chain retry policy helpers.
 */
export function createSpectatorChainRetryPolicy() {
  return {
    getRetryState(attemptCount = 0) {
      const normalizedAttemptCount =
        Number.isInteger(attemptCount) && attemptCount > 0 ? attemptCount : 0;

      if (normalizedAttemptCount >= SPECTATOR_CHAIN_MAX_AUTOMATIC_RETRIES) {
        return {
          allowAutomaticRetry: false,
          attemptCount: normalizedAttemptCount,
          retryMode: 'manual_retry_required'
        };
      }

      return {
        allowAutomaticRetry: true,
        attemptCount: normalizedAttemptCount,
        retriesRemaining: SPECTATOR_CHAIN_MAX_AUTOMATIC_RETRIES - normalizedAttemptCount,
        retryMode: 'auto_retry'
      };
    }
  };
}

