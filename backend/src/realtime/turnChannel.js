/* Purpose: Broadcast UC-06 turn feedback and turn-state realtime events. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create an in-memory turn-feedback realtime channel.
 */
export function createTurnChannel() {
  const listenersByMatchId = new Map();
  const eventsByMatchId = new Map();

  function publish(matchId, eventType, payload) {
    const event = {
      eventType,
      payload: cloneValue(payload)
    };
    const events = eventsByMatchId.get(matchId) ?? [];
    events.push(event);
    eventsByMatchId.set(matchId, events);

    for (const listener of listenersByMatchId.get(matchId) ?? []) {
      listener(cloneValue(event));
    }

    return cloneValue(event);
  }

  return {
    clear() {
      listenersByMatchId.clear();
      eventsByMatchId.clear();
    },
    listPublishedEvents(matchId) {
      return (eventsByMatchId.get(matchId) ?? []).map(cloneValue);
    },
    publishTurnGuessEvent({ eventType, matchId, payload }) {
      return publish(matchId, eventType, payload);
    },
    publishTurnAdvance({ matchId, payload }) {
      return publish(matchId, 'match.turn.advance', payload);
    },
    publishTurnState({ matchId, payload }) {
      return publish(matchId, 'match.turn.state', payload);
    },
    publishTurnDesync({ matchId, payload }) {
      return publish(matchId, 'match.turn.desync', payload);
    },
    publishTurnResyncFailed({ matchId, payload }) {
      return publish(matchId, 'match.turn.resync.failed', payload);
    },
    publishTurnPause({ matchId, payload }) {
      return publish(matchId, 'match.turn.pause', payload);
    },
    publishValidationResult({ matchId, payload }) {
      return publish(matchId, 'submission_validation_result', payload);
    },
    subscribe(matchId, listener) {
      const listeners = listenersByMatchId.get(matchId) ?? new Set();
      listeners.add(listener);
      listenersByMatchId.set(matchId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByMatchId.delete(matchId);
        }
      };
    }
  };
}
