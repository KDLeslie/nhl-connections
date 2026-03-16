/* Purpose: Broadcast deterministic per-user realtime events for the UC-21 friends feature. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the stable realtime stream identifier for a friends user stream.
 * @param {{ userId: string }} options
 */
export function createFriendsStreamId({ userId }) {
  return `user:${userId}`;
}

/**
 * Create the friends realtime event publisher.
 */
export function createFriendsEventsPublisher() {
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
 * Publish the same event to one or more user streams.
 * @param {{
 *   eventType: string,
 *   friendsEventsPublisher?: ReturnType<typeof createFriendsEventsPublisher> | null,
 *   payload: Record<string, unknown>,
 *   userIds: string[]
 * }} options
 */
export function publishFriendsEvent({
  eventType,
  friendsEventsPublisher,
  payload,
  userIds
}) {
  if (!friendsEventsPublisher) {
    return;
  }

  for (const userId of userIds) {
    friendsEventsPublisher.publish({
      eventType,
      payload,
      streamId: createFriendsStreamId({
        userId
      })
    });
  }
}

