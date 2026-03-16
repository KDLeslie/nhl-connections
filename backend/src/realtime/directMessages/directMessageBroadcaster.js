/* Purpose: Broadcast per-user direct-message events with deterministic thread scoping for UC-24. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the stable stream identifier for one thread subscription.
 * @param {{ threadId: string, userId: string }} options
 */
export function createDirectMessageStreamId({ threadId, userId }) {
  return `${threadId}::${userId}`;
}

/**
 * Create the in-memory direct-message broadcaster.
 */
export function createDirectMessageBroadcaster() {
  const listenersByStreamId = new Map();
  const eventsByStreamId = new Map();

  return {
    listPublishedEvents({ threadId, userId }) {
      return (eventsByStreamId.get(createDirectMessageStreamId({ threadId, userId })) ?? []).map(
        cloneValue
      );
    },
    publish({ eventType, payload, threadId, userId }) {
      const streamId = createDirectMessageStreamId({ threadId, userId });
      const event = cloneValue({
        eventType,
        payload
      });
      const currentEvents = eventsByStreamId.get(streamId) ?? [];
      currentEvents.push(event);
      eventsByStreamId.set(streamId, currentEvents);

      for (const listener of listenersByStreamId.get(streamId) ?? []) {
        listener(cloneValue(event));
      }

      return cloneValue(event);
    },
    publishToUsers({ eventType, payload, threadId, userIds }) {
      return userIds.map((userId) =>
        this.publish({
          eventType,
          payload,
          threadId,
          userId
        })
      );
    },
    subscribe({ threadId, userId }, listener) {
      const streamId = createDirectMessageStreamId({ threadId, userId });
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

