/* Purpose: Provide a lightweight client-side event bus for private-lobby UI state updates and tests. */
import type { LobbyClientEvent } from '../../types/lobby';

function cloneEvent<TEvent extends LobbyClientEvent>(event: TEvent): TEvent {
  return structuredClone(event);
}

/**
 * Create the client-side lobby event bus.
 */
export function createLobbyEventsClient() {
  const listeners = new Set<(event: LobbyClientEvent) => void>();
  const events: LobbyClientEvent[] = [];

  return {
    listEvents() {
      return events.map(cloneEvent);
    },
    publish<TEvent extends LobbyClientEvent>(event: TEvent) {
      const clonedEvent = cloneEvent(event);
      events.push(clonedEvent);

      for (const listener of listeners) {
        listener(cloneEvent(clonedEvent));
      }

      return cloneEvent(clonedEvent);
    },
    subscribe(listener: (event: LobbyClientEvent) => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
}
