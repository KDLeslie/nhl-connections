/* Purpose: Broadcast deterministic UC-40 match-state, conflict, and connection events to tests and clients. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create an in-memory realtime channel for authoritative match events.
 */
export function createMatchRealtimeChannel() {
  const listenersByMatchId = new Map();
  const eventsByMatchId = new Map();

  function publish(matchId, eventType, payload) {
    const event = cloneValue({
      eventType,
      payload
    });
    const events = eventsByMatchId.get(matchId) ?? [];
    events.push(event);
    eventsByMatchId.set(matchId, events);

    for (const listener of listenersByMatchId.get(matchId) ?? []) {
      listener(cloneValue(event));
    }

    return event;
  }

  return {
    clear() {
      listenersByMatchId.clear();
      eventsByMatchId.clear();
    },
    listPublishedEvents(matchId) {
      return (eventsByMatchId.get(matchId) ?? []).map(cloneValue);
    },
    publish(matchId, eventType, payload) {
      return publish(matchId, eventType, payload);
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
