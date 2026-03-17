/* Purpose: Broadcast UC-05 join and state-sync realtime events to stream subscribers and tests. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build a stable stream id for join events.
 * @param {string} playerIdentity
 */
export function createMatchStreamId(playerIdentity) {
  return playerIdentity;
}

/**
 * Create an in-memory channel publisher/subscriber for join-match events.
 */
export function createMatchChannel() {
  const listenersByStreamId = new Map();
  const eventsByStreamId = new Map();

  return {
    clear() {
      listenersByStreamId.clear();
      eventsByStreamId.clear();
    },
    listPublishedEvents(streamId) {
      return (eventsByStreamId.get(streamId) ?? []).map(cloneValue);
    },
    publish({ eventType, payload, streamId }) {
      const event = cloneValue({
        eventType,
        payload
      });
      const events = eventsByStreamId.get(streamId) ?? [];
      events.push(event);
      eventsByStreamId.set(streamId, events);

      for (const listener of listenersByStreamId.get(streamId) ?? []) {
        listener(cloneValue(event));
      }

      return cloneValue(event);
    },
    subscribe(streamId, listener) {
      const listeners = listenersByStreamId.get(streamId) ?? new Set();
      listeners.add(listener);
      listenersByStreamId.set(streamId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByStreamId.delete(streamId);
        }
      };
    }
  };
}
