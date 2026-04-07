/* Purpose: Publish and subscribe UC-15 powerup feedback events for live explicit messaging and state-only updates. */

/**
 * Create an in-memory realtime gateway for UC-15 match powerup feedback events.
 */
export function createMatchPowerupFeedbackGateway() {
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
    publishFallbackRecovery(payload) {
      const event = {
        eventType: 'powerup_feedback_fallback_recovered',
        payload: structuredClone(payload)
      };
      emit(payload.matchId, event);
      return event;
    },
    publishPowerupFeedback(payload) {
      const event = {
        eventType: 'powerup_feedback',
        payload: structuredClone(payload)
      };
      emit(payload.matchId, event);
      return event;
    },
    publishReconnectSummary(payload) {
      const event = {
        eventType: 'powerup_feedback_reconnect_summary',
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
