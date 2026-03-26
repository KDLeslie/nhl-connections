/* Purpose: Provide the UC-42 reconnect-window and exponential-backoff policy helpers. */
import {
  RECONNECT_WINDOW_MS,
  RESYNC_BACKOFF_SEQUENCE_MS
} from '../../models/sync/sync-policy-profile.js';

/**
 * Create the reconnect policy service.
 */
export function createConnectionPolicyService() {
  return {
    getReconnectWindowMs() {
      return RECONNECT_WINDOW_MS;
    },
    getReconnectWindowSeconds() {
      return RECONNECT_WINDOW_MS / 1_000;
    },
    getBackoffDelayMs(attemptNumber) {
      if (!Number.isInteger(attemptNumber) || attemptNumber <= 0) {
        throw new Error('attemptNumber must be a positive integer.');
      }

      return RESYNC_BACKOFF_SEQUENCE_MS[Math.min(attemptNumber - 1, RESYNC_BACKOFF_SEQUENCE_MS.length - 1)];
    },
    isWithinReconnectWindow({ deadlineAt, now }) {
      return new Date(now).getTime() <= new Date(deadlineAt).getTime();
    }
  };
}
