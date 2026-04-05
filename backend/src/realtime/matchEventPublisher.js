/* Purpose: Provide UC-46 event publish/subscribe utilities for connection and timeout channels. */

function cloneValue(value) {
  return structuredClone(value);
}

function createKey({ channel, matchId }) {
  return `${channel}:${matchId}`;
}

/**
 * Create a lightweight in-memory event publisher for UC-46 realtime events.
 */
export function createMatchEventPublisher() {
  const listenersByKey = new Map();
  const eventsByKey = new Map();

  return {
    clear() {
      listenersByKey.clear();
      eventsByKey.clear();
    },
    listPublishedEvents({ channel, matchId }) {
      return (eventsByKey.get(createKey({ channel, matchId })) ?? []).map(cloneValue);
    },
    publish({ channel, matchId, eventType, payload }) {
      const key = createKey({ channel, matchId });
      const event = cloneValue({
        eventType,
        payload
      });
      const events = eventsByKey.get(key) ?? [];
      events.push(event);
      eventsByKey.set(key, events);

      for (const listener of listenersByKey.get(key) ?? []) {
        listener(cloneValue(event));
      }

      return cloneValue(event);
    },
    subscribe({ channel, matchId, listener }) {
      const key = createKey({ channel, matchId });
      const listeners = listenersByKey.get(key) ?? new Set();
      listeners.add(listener);
      listenersByKey.set(key, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByKey.delete(key);
        }
      };
    }
  };
}
