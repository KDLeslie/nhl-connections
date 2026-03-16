/* Purpose: Broadcast UC-19 lobby-invite events to deterministic per-account realtime streams. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the stable realtime stream identifier for a registered player.
 * @param {{ accountId: string }} options
 */
export function createLobbyInviteStreamId({ accountId }) {
  return `account:${accountId}`;
}

/**
 * Create the lobby-invite realtime event publisher.
 */
export function createLobbyInviteEventsPublisher() {
  const listenersByStreamId = new Map();
  const publishedEventsByStreamId = new Map();

  return {
    clear() {
      listenersByStreamId.clear();
      publishedEventsByStreamId.clear();
    },
    listPublishedEvents(streamId) {
      return (publishedEventsByStreamId.get(streamId) ?? []).map(cloneValue);
    },
    publish({ eventType, payload, streamId }) {
      const event = cloneValue({
        eventType,
        payload
      });
      const publishedEvents = publishedEventsByStreamId.get(streamId) ?? [];
      publishedEvents.push(event);
      publishedEventsByStreamId.set(streamId, publishedEvents);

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
