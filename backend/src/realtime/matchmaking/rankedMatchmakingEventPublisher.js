/* Purpose: Publish and replay ranked queue events for UC-28 realtime notification and resync tests. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Build the ranked matchmaking event stream id for one player.
 * @param {{ playerId: string }} options
 */
export function createRankedMatchmakingStreamId({ playerId }) {
  return String(playerId);
}

/**
 * Create the in-memory ranked matchmaking event publisher.
 */
export function createRankedMatchmakingEventPublisher() {
  const listenersByStreamId = new Map();
  const eventsByStreamId = new Map();
  const eventsByRequestId = new Map();

  return {
    clear() {
      listenersByStreamId.clear();
      eventsByStreamId.clear();
      eventsByRequestId.clear();
    },
    listEventsForPlayer(playerId) {
      const streamId = createRankedMatchmakingStreamId({ playerId });
      return (eventsByStreamId.get(streamId) ?? []).map(cloneValue);
    },
    listEventsForRequest(requestId) {
      return (eventsByRequestId.get(requestId) ?? []).map(cloneValue);
    },
    publish({ eventType, payload, playerId, requestId }) {
      const streamId = createRankedMatchmakingStreamId({ playerId });
      const event = cloneValue({
        eventType,
        payload,
        requestId,
        streamId
      });

      const streamEvents = eventsByStreamId.get(streamId) ?? [];
      streamEvents.push(event);
      eventsByStreamId.set(streamId, streamEvents);

      const requestEvents = eventsByRequestId.get(requestId) ?? [];
      requestEvents.push(event);
      eventsByRequestId.set(requestId, requestEvents);

      for (const listener of listenersByStreamId.get(streamId) ?? []) {
        listener(cloneValue(event));
      }

      return cloneValue(event);
    },
    subscribe(playerId, listener) {
      const streamId = createRankedMatchmakingStreamId({ playerId });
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
