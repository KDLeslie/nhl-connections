/* Purpose: Publish and subscribe UC-13 powerup applied/rejected events on a match-scoped realtime channel. */

/**
 * Create an in-memory realtime gateway for match powerup events.
 */
export function createMatchPowerupGateway() {
  const listenersByMatchId = new Map();
  const eventLogByMatchId = new Map();

  function emit(matchId, event) {
    const listeners = listenersByMatchId.get(matchId) ?? new Set();
    const currentLog = eventLogByMatchId.get(matchId) ?? [];
    currentLog.push(structuredClone(event));
    eventLogByMatchId.set(matchId, currentLog);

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
    publishActivationRejected({
      activationRequestId,
      matchId,
      message,
      outcome,
      recipientParticipantIds
    }) {
      const event = {
        eventType: 'powerup_activation_rejected',
        payload: {
          activationRequestId,
          matchId,
          message,
          outcome,
          recipientParticipantIds: [...recipientParticipantIds]
        }
      };
      emit(matchId, event);
      return event;
    },
    publishStateApplied({
      affectedParticipantIds,
      dispatchedAt,
      effectSummary,
      matchId,
      state,
      stateVersion,
      triggeringPowerupId
    }) {
      const event = {
        eventType: 'powerup_state_applied',
        payload: {
          affectedParticipantIds: [...affectedParticipantIds],
          dispatchedAt,
          effectSummary,
          matchId,
          state: structuredClone(state),
          stateVersion,
          triggeringPowerupId
        }
      };
      emit(matchId, event);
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
