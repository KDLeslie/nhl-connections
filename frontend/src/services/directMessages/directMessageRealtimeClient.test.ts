/* Purpose: Verify the UC-24 direct-message realtime client clones and broadcasts local events safely. */
import { describe, expect, it } from 'vitest';
import { createDirectMessageRealtimeClient } from './directMessageRealtimeClient';

describe('directMessageRealtimeClient', () => {
  it('publishes and lists cloned events for subscribers', () => {
    const client = createDirectMessageRealtimeClient();
    const receivedEvents: Array<{ type: string }> = [];
    const unsubscribe = client.subscribe((event) => {
      receivedEvents.push(event);
    });

    const publishedEvent = client.publish({
      messageId: 'message-1',
      recipientId: 'friend-1',
      threadId: 'thread-1',
      type: 'dm.delivery.pending'
    });
    unsubscribe();

    expect(publishedEvent).toEqual({
      messageId: 'message-1',
      recipientId: 'friend-1',
      threadId: 'thread-1',
      type: 'dm.delivery.pending'
    });
    expect(receivedEvents).toEqual([
      {
        messageId: 'message-1',
        recipientId: 'friend-1',
        threadId: 'thread-1',
        type: 'dm.delivery.pending'
      }
    ]);
    expect(client.listEvents()).toEqual([
      {
        messageId: 'message-1',
        recipientId: 'friend-1',
        threadId: 'thread-1',
        type: 'dm.delivery.pending'
      }
    ]);
  });
});
