/* Purpose: Publish and subscribe UC-16 opponent powerup usage events for live delivery and reconnect-time summaries. */

/**
 * Create an in-memory realtime gateway for UC-16 opponent usage events.
 */
export function createOpponentPowerupUsageGateway() {
  const listenersByMatchId = new Map();
  const eventLogByMatchId = new Map();

  function emit(matchId, event) {
    const listeners = listenersByMatchId.get(matchId) ?? new Set();
    const eventLog = eventLogByMatchId.get(matchId) ?? [];
    eventLog.push(structuredClone(event));
    eventLogByMatchId.set(matchId, eventLog);

    for (const listener of listeners) {
      listener(structuredClone(event));
    }
  }

  return {
    clearMatch(matchId) {
      listenersByMatchId.delete(matchId);
      eventLogByMatchId.delete(matchId);
    },

    getEventLog(matchId) {
      return structuredClone(eventLogByMatchId.get(matchId) ?? []);
    },

    publishOpponentPowerupUsage(payload) {
      const event = {
        eventType: 'opponent_powerup_usage',
        payload: structuredClone(payload)
      };
      emit(payload.matchId, event);
      return event;
    },

    publishReconnectSummary(payload) {
      const event = {
        eventType: 'opponent_powerup_reconnect_summary',
        payload: structuredClone(payload)
      };
      emit(payload.matchId, event);
      return event;
    },

    subscribeMatchUpdates(matchId, listener) {
      const listeners = listenersByMatchId.get(matchId) ?? new Set();
      listeners.add(listener);
      listenersByMatchId.set(matchId, listeners);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
