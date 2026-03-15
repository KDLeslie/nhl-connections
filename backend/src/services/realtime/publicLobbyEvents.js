/* Purpose: Broadcast UC-18 public-lobby matchmaking events to test observers and future realtime clients. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the stable event-stream identifier for a public-lobby player.
 * @param {{
 *   accountId?: string,
 *   guestSessionId?: string,
 *   role: string
 * }} player
 */
export function createPublicLobbyStreamId(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

/**
 * Create the public-lobby realtime event publisher.
 */
export function createPublicLobbyEventsPublisher() {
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
