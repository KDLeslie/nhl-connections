/* Purpose: Simulate UC-42 WebSocket match-scoped sync and connection-status subscriptions for backend integration tests. */

/**
 * Create one match-scoped channel router.
 * @param {{
 *   accessControl?: ReturnType<import('../middleware/sync-access-control.js').createSyncAccessControl>,
 *   broadcastService: ReturnType<import('../../services/sync/turn-timer-broadcast-service.js').createTurnTimerBroadcastService>,
 *   isolationGuard?: ReturnType<import('../../services/sync/match-isolation-guard.js').createMatchIsolationGuard>
 * }} options
 */
export function createSyncChannelRouter({
  accessControl,
  broadcastService,
  isolationGuard
}) {
  const connectionEventsByMatchId = new Map();

  function publishConnectionState(matchId, payload) {
    const events = connectionEventsByMatchId.get(matchId) ?? [];
    const event = {
      eventType: 'connection_state_changed',
      payload: structuredClone(payload)
    };
    events.push(event);
    connectionEventsByMatchId.set(matchId, events);
    return structuredClone(event);
  }

  return {
    listConnectionEvents(matchId) {
      return (connectionEventsByMatchId.get(matchId) ?? []).map((event) => structuredClone(event));
    },
    listSyncEvents(matchId) {
      return broadcastService.listPublishedEvents(matchId);
    },
    publishConnectionState,
    registerMatchChannel(request) {
      accessControl?.requireMatchSubscription()(request, {}, (error) => {
        if (error) {
          throw error;
        }
      });

      return {
        channel: `match/${request.params.matchId}/sync`,
        matchId: request.params.matchId
      };
    },
    routeSyncEvent(matchId, event) {
      isolationGuard?.assertSameMatch(matchId, event);
      return broadcastService.listPublishedEvents(matchId).find(
        (candidate) => candidate.eventId === event.eventId
      ) ?? null;
    }
  };
}
