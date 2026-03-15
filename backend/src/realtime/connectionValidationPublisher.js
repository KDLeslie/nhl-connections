/* Purpose: Broadcast one authoritative UC-35 validation result to every subscribed match participant. */

function clonePayload(payload) {
  return structuredClone(payload);
}

/**
 * Create the validation-result publisher.
 */
export function createConnectionValidationPublisher() {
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
    publishValidationResult({ matchId, payload }) {
      const eventPayload = clonePayload(payload);
      const matchEvents = publishedEventsByMatchId.get(matchId) ?? [];
      matchEvents.push(eventPayload);
      publishedEventsByMatchId.set(matchId, matchEvents);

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
