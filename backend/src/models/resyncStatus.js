/* Purpose: Represent UC-08 client resynchronization lifecycle state in authoritative snapshots. */

export const RESYNC_STATE = Object.freeze({
  FAILED: 'failed',
  IDLE: 'idle',
  RESYNCING: 'resyncing'
});

/**
 * Create one resync-status record.
 * @param {{
 *   errorMessage?: string | null,
 *   lastSnapshotAt?: string | null,
 *   resyncRequestedAt?: string | null,
 *   resyncState: 'failed' | 'idle' | 'resyncing'
 * }} input
 */
export function createResyncStatus(input) {
  return {
    errorMessage: input.errorMessage ?? null,
    lastSnapshotAt: input.lastSnapshotAt ?? null,
    resyncRequestedAt: input.resyncRequestedAt ?? null,
    resyncState: input.resyncState
  };
}
