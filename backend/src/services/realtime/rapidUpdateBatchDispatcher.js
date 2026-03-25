/* Purpose: Consolidate rapid authoritative updates into a fixed 100ms broadcast window for UC-40. */

const BATCH_WINDOW_MS = 100;

/**
 * Create a simple in-memory 100ms batching dispatcher.
 */
export function createRapidUpdateBatchDispatcher() {
  const pendingByMatchId = new Map();

  return {
    batchWindowMs: BATCH_WINDOW_MS,
    enqueue({ matchId, orderedState }) {
      const pending = pendingByMatchId.get(matchId);
      if (!pending) {
        pendingByMatchId.set(matchId, {
          firstPublishedAt: orderedState.publishedAt,
          orderedState,
          updateCount: 1
        });
        return {
          batched: false,
          ready: false
        };
      }

      pending.orderedState = orderedState;
      pending.updateCount += 1;
      return {
        batched: true,
        ready: false
      };
    },
    flush(matchId) {
      const pending = pendingByMatchId.get(matchId);
      if (!pending) {
        return null;
      }

      pendingByMatchId.delete(matchId);
      return {
        batchWindowMs: pending.updateCount > 1 ? BATCH_WINDOW_MS : 0,
        batched: pending.updateCount > 1,
        orderedState: structuredClone(pending.orderedState),
        updateCount: pending.updateCount
      };
    }
  };
}
