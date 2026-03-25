/* Purpose: Publish in-memory spectator-chain snapshot, update, restricted, error, and resync events. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create an in-memory spectator-chain realtime channel.
 */
export function createSpectatorChainWs() {
  const listenersByMatchId = new Map();
  const eventsByMatchId = new Map();

  function publish(matchId, eventType, payload) {
    const event = {
      eventType,
      payload: cloneValue(payload)
    };
    const events = eventsByMatchId.get(matchId) ?? [];
    events.push(event);
    eventsByMatchId.set(matchId, events);

    for (const listener of listenersByMatchId.get(matchId) ?? []) {
      listener(cloneValue(event));
    }

    return cloneValue(event);
  }

  return {
    clear() {
      listenersByMatchId.clear();
      eventsByMatchId.clear();
    },
    listPublishedEvents(matchId) {
      return (eventsByMatchId.get(matchId) ?? []).map(cloneValue);
    },
    publishChainError({ matchId, payload }) {
      return publish(matchId, 'chain.error', payload);
    },
    publishChainRestricted({ matchId, payload }) {
      return publish(matchId, 'chain.restricted', payload);
    },
    publishChainSnapshot({ matchId, payload }) {
      return publish(matchId, 'chain.snapshot', payload);
    },
    publishChainUpdate({ matchId, payload }) {
      return publish(matchId, 'chain.update', payload);
    },
    publishResyncRequired({ matchId, payload }) {
      return publish(matchId, 'chain.resync_required', payload);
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

