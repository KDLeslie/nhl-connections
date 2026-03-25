/* Purpose: Expose UC-40 authoritative realtime subscription metadata and callback wiring. */

/**
 * Create the realtime subscription helper.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createSubscribeMatchUpdates({
  realtimeMatchService
}) {
  return {
    describe(matchId) {
      realtimeMatchService.getMatch(matchId);
      return {
        channel: `match/${matchId}/authoritative-state`,
        eventTypes: [
          'authoritative_state_updated',
          'action_conflict_resolved',
          'participant_connection_state_changed'
        ],
        matchId
      };
    },
    subscribe(matchId, listener) {
      return realtimeMatchService.subscribe(matchId, listener);
    }
  };
}
