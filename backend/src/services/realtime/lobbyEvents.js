/* Purpose: Broadcast authoritative UC-17 lobby lifecycle events to subscribers and test observers. */

function cloneEvent(event) {
  return structuredClone(event);
}

/**
 * Create the private-lobby realtime event publisher.
 */
export function createLobbyEventsPublisher() {
  const listenersByLobbyId = new Map();
  const publishedEventsByLobbyId = new Map();

  return {
    clear() {
      listenersByLobbyId.clear();
      publishedEventsByLobbyId.clear();
    },
    listPublishedEvents(lobbyId) {
      return (publishedEventsByLobbyId.get(lobbyId) ?? []).map(cloneEvent);
    },
    publish({ eventType, lobbyId, payload }) {
      const event = cloneEvent({
        eventType,
        payload
      });
      const publishedEvents = publishedEventsByLobbyId.get(lobbyId) ?? [];
      publishedEvents.push(event);
      publishedEventsByLobbyId.set(lobbyId, publishedEvents);

      for (const listener of listenersByLobbyId.get(lobbyId) ?? []) {
        listener(cloneEvent(event));
      }

      return cloneEvent(event);
    },
    subscribe(lobbyId, listener) {
      const listeners = listenersByLobbyId.get(lobbyId) ?? new Set();
      listeners.add(listener);
      listenersByLobbyId.set(lobbyId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByLobbyId.delete(lobbyId);
        }
      };
    }
  };
}
