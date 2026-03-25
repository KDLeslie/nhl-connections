/* Purpose: Broadcast deterministic UC-20 spectate-invite lifecycle events on match-scoped streams. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the stable realtime stream identifier for one match.
 * @param {{ matchId: string }} options
 */
export function createSpectateInviteStreamId({ matchId }) {
  return `match:${matchId}`;
}

/**
 * Create the in-memory spectate invite realtime publisher.
 */
export function createSpectateInviteEventsPublisher() {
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

/**
 * Publish one spectate invite event to the match stream.
 * @param {{
 *   eventType: string,
 *   matchId: string,
 *   payload: Record<string, unknown>,
 *   spectateInviteEventsPublisher?: ReturnType<typeof createSpectateInviteEventsPublisher> | null
 * }} options
 */
export function publishSpectateInviteEvent({
  eventType,
  matchId,
  payload,
  spectateInviteEventsPublisher
}) {
  if (!spectateInviteEventsPublisher) {
    return null;
  }

  return spectateInviteEventsPublisher.publish({
    eventType,
    payload,
    streamId: createSpectateInviteStreamId({
      matchId
    })
  });
}
