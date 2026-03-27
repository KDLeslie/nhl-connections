/* Purpose: Publish UC-43 authoritative state updates through the existing realtime broadcast service. */

/**
 * Create the authoritative-state publisher.
 * @param {{
 *   broadcastService: ReturnType<import('../services/realtime/matchStateBroadcastService.js').createMatchStateBroadcastService>
 * }} options
 */
export function createPublishAuthoritativeState({
  broadcastService
}) {
  return {
    publish({ matchId, orderedState }) {
      return broadcastService.publishStateUpdate({
        appliedFromActionId: orderedState.appliedFromActionId,
        batchWindowMs: 0,
        batched: false,
        matchId,
        publishedAt: orderedState.publishedAt,
        state: orderedState.state,
        stateVersion: orderedState.state.stateVersion
      });
    }
  };
}

