/* Purpose: Broadcast authoritative UC-36 accepted-connection metadata to active match participants. */

function clonePayload(payload) {
  return structuredClone(payload);
}

/**
 * Create the UC-36 accepted-metadata broadcast channel.
 */
export function createConnectionMetadataChannel() {
  const listenersByMatchId = new Map();
  const publishedEventsByMatchId = new Map();

  return {
    clear() {
      listenersByMatchId.clear();
      publishedEventsByMatchId.clear();
    },
    listPublishedEvents(matchId) {
      return (publishedEventsByMatchId.get(matchId) ?? []).map(clonePayload);
    },
    publishAcceptedConnectionMetadata({ matchId, payload }) {
      const eventPayload = clonePayload(payload);
      const publishedEvents = publishedEventsByMatchId.get(matchId) ?? [];
      publishedEvents.push(eventPayload);
      publishedEventsByMatchId.set(matchId, publishedEvents);

      for (const listener of listenersByMatchId.get(matchId) ?? []) {
        listener(clonePayload(eventPayload));
      }

      return eventPayload;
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
