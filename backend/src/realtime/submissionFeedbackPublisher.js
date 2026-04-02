/* Purpose: Broadcast UC-45 submission feedback events to match participants. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the submission feedback publisher.
 */
export function createSubmissionFeedbackPublisher() {
  const listenersByMatchId = new Map();
  const publishedByMatchId = new Map();

  return {
    clear() {
      listenersByMatchId.clear();
      publishedByMatchId.clear();
    },
    listPublishedEvents(matchId) {
      return (publishedByMatchId.get(matchId) ?? []).map(cloneValue);
    },
    publish({ matchId, payload }) {
      const eventPayload = cloneValue(payload);
      const events = publishedByMatchId.get(matchId) ?? [];
      events.push(eventPayload);
      publishedByMatchId.set(matchId, events);

      for (const listener of listenersByMatchId.get(matchId) ?? []) {
        listener(cloneValue(eventPayload));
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
