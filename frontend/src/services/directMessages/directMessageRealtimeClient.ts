/* Purpose: Provide a lightweight client-side direct-message event bus for UC-24 UI state updates and tests. */
import type { DirectMessage } from './directMessageClient';

export type DirectMessageRealtimeEvent =
  | {
      message: DirectMessage;
      threadId: string;
      type: 'dm.message.received';
    }
  | {
      messageId: string;
      recipientId: string;
      threadId: string;
      type: 'dm.delivery.pending';
    }
  | {
      hiddenLocally: boolean;
      threadId: string;
      type: 'dm.thread.hidden';
    };

function cloneEvent<TEvent extends DirectMessageRealtimeEvent>(event: TEvent): TEvent {
  return structuredClone(event);
}

/**
 * Create the local direct-message realtime client.
 */
export function createDirectMessageRealtimeClient() {
  const events: DirectMessageRealtimeEvent[] = [];
  const listeners = new Set<(event: DirectMessageRealtimeEvent) => void>();

  return {
    listEvents() {
      return events.map(cloneEvent);
    },
    publish<TEvent extends DirectMessageRealtimeEvent>(event: TEvent) {
      const clonedEvent = cloneEvent(event);
      events.push(clonedEvent);

      for (const listener of listeners) {
        listener(cloneEvent(clonedEvent));
      }

      return cloneEvent(clonedEvent);
    },
    subscribe(listener: (event: DirectMessageRealtimeEvent) => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
}

