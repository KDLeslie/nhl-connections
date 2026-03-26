/* Purpose: Define the normative UC-42 synchronization policy constants used by backend and diagnostics flows. */

export const RECONNECT_WINDOW_MS = 30_000;
export const PERSISTENT_DESYNC_THRESHOLD_MS = 3_000;
export const RESYNC_BACKOFF_SEQUENCE_MS = Object.freeze([1_000, 2_000, 4_000, 8_000, 15_000]);

/**
 * Return the immutable synchronization policy profile for one match runtime.
 */
export function createSyncPolicyProfile() {
  return Object.freeze({
    persistentDesyncThresholdMs: PERSISTENT_DESYNC_THRESHOLD_MS,
    reconnectWindowMs: RECONNECT_WINDOW_MS,
    reconnectWindowSeconds: RECONNECT_WINDOW_MS / 1_000,
    resyncBackoffSequenceMs: [...RESYNC_BACKOFF_SEQUENCE_MS]
  });
}
