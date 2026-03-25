/* Purpose: Define shared realtime event identifiers for chain history and timeout synchronization flows. */

export const CHAIN_EVENT_TYPE = Object.freeze({
  RESYNC_FAILED: 'chain.resync_failed',
  RESYNC_REQUIRED: 'chain.resync_required',
  UPDATED: 'chain.updated'
});

export const TIMEOUT_EVENT_TYPE = Object.freeze({
  RESOLVED: 'timeout.resolved',
  TIMER_RESYNC: 'timer.resync'
});
