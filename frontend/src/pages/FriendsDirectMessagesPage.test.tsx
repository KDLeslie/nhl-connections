/* Purpose: Verify the direct-messages page refreshes selected threads and reports successful sends. */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FriendsDirectMessagesPage } from './FriendsDirectMessagesPage';
import { createDirectMessageRealtimeClient } from '../services/directMessages/directMessageRealtimeClient';

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
  });
  await act(async () => {
    await Promise.resolve();
  });
}

describe('FriendsDirectMessagesPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('refreshes the selected thread on an interval and announces delivered sends', async () => {
    vi.useFakeTimers();
    const eventClient = createDirectMessageRealtimeClient();
    const onStatusNotice = vi.fn();
    const onThreadOpened = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: true,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });
    const sendMessage = vi.fn().mockResolvedValue({
      kind: 'success',
      message: {
        clientMessageId: 'client-1',
        content: 'hello there',
        createdAt: '2026-04-06T20:05:00.000Z',
        deliveryState: 'delivered_online',
        messageId: 'message-1',
        recipientId: 'friend-1',
        senderId: 'account-1',
        threadId: 'thread-1'
      }
    });

    render(
      <FriendsDirectMessagesPage
        eventClient={eventClient}
        loadFriends={loadFriends}
        loadThread={loadThread}
        onStatusNotice={onStatusNotice}
        onThreadOpened={onThreadOpened}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        threadRefreshIntervalMilliseconds={25}
      />
    );

    await flushMicrotasks();
    expect(screen.getByRole('button', { name: /open taylor/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /open taylor/i }));

    await flushMicrotasks();
    expect(loadThread).toHaveBeenCalledTimes(1);
    expect(onThreadOpened).toHaveBeenCalledWith('friend-1');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(25);
      await Promise.resolve();
    });
    await flushMicrotasks();

    expect(loadThread).toHaveBeenCalledTimes(2);

    fireEvent.change(screen.getByLabelText(/^message$/i), { target: { value: 'hello there' } });
    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));

    await flushMicrotasks();
    expect(sendMessage).toHaveBeenCalledTimes(1);
    expect(onStatusNotice).toHaveBeenCalledWith('Message sent.');
    expect(screen.getByText('hello there')).toBeInTheDocument();
  });

  it('opens the initial friend thread automatically and keeps repeating background refreshes at supported intervals', async () => {
    vi.useFakeTimers();
    const onThreadOpened = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: true,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });

    render(
      <FriendsDirectMessagesPage
        initialFriendId="friend-1"
        loadFriends={loadFriends}
        loadThread={loadThread}
        onThreadOpened={onThreadOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        threadRefreshIntervalMilliseconds={100}
      />
    );

    await flushMicrotasks();
    expect(loadThread).toHaveBeenCalledTimes(1);
    expect(onThreadOpened).toHaveBeenCalledWith('friend-1');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
      await Promise.resolve();
    });
    await flushMicrotasks();

    expect(loadThread).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
      await Promise.resolve();
    });
    await flushMicrotasks();

    expect(loadThread).toHaveBeenCalledTimes(3);
  });

  it('does not auto-open an initial friend when that friend is absent from the loaded list', async () => {
    const onThreadOpened = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: true,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-2',
          username: 'Morgan'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn();

    render(
      <FriendsDirectMessagesPage
        initialFriendId="friend-1"
        loadFriends={loadFriends}
        loadThread={loadThread}
        onThreadOpened={onThreadOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await flushMicrotasks();

    expect(loadThread).not.toHaveBeenCalled();
    expect(onThreadOpened).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /open morgan/i })).toBeInTheDocument();
  });

  it('announces pending offline delivery and clears stale status when a realtime message arrives', async () => {
    const eventClient = createDirectMessageRealtimeClient();
    const onStatusNotice = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: false,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });
    const sendMessage = vi.fn().mockResolvedValue({
      kind: 'success',
      message: {
        clientMessageId: 'client-pending',
        content: 'stored for later',
        createdAt: '2026-04-06T20:06:00.000Z',
        deliveryState: 'pending_offline_delivery',
        messageId: 'message-pending',
        recipientId: 'friend-1',
        senderId: 'account-1',
        threadId: 'thread-1'
      }
    });

    render(
      <FriendsDirectMessagesPage
        eventClient={eventClient}
        loadFriends={loadFriends}
        loadThread={loadThread}
        onStatusNotice={onStatusNotice}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        threadRefreshIntervalMilliseconds={5000}
      />
    );

    await flushMicrotasks();
    fireEvent.click(screen.getByRole('button', { name: /open taylor/i }));

    await flushMicrotasks();
    expect(screen.getByRole('status')).toHaveTextContent('No messages yet.');

    fireEvent.change(screen.getByLabelText(/^message$/i), {
      target: { value: 'stored for later' }
    });
    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));

    await flushMicrotasks();

    expect(onStatusNotice).toHaveBeenCalledWith('Message stored and pending delivery.');
    expect(screen.getByRole('status')).toHaveTextContent('Message stored and pending delivery.');

    await act(async () => {
      eventClient.publish({
        message: {
          clientMessageId: 'client-live',
          content: 'friend replied',
          createdAt: '2026-04-06T20:07:00.000Z',
          deliveryState: 'presented_after_reconnect',
          messageId: 'message-live',
          recipientId: 'account-1',
          senderId: 'friend-1',
          threadId: 'thread-1'
        },
        threadId: 'thread-1',
        type: 'dm.message.received'
      });
      await Promise.resolve();
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('friend replied')).toBeInTheDocument();
  });

  it('announces duplicate sends without clearing the composer draft', async () => {
    const onStatusNotice = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: true,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });
    const sendMessage = vi.fn().mockResolvedValue({
      clientMessageId: 'client-duplicate',
      dedupeWindowSeconds: 600,
      existingMessageId: 'message-1',
      kind: 'duplicate',
      threadId: 'thread-1'
    });

    render(
      <FriendsDirectMessagesPage
        loadFriends={loadFriends}
        loadThread={loadThread}
        onStatusNotice={onStatusNotice}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await flushMicrotasks();
    fireEvent.click(screen.getByRole('button', { name: /open taylor/i }));
    await flushMicrotasks();

    const composer = screen.getByLabelText(/^message$/i);
    fireEvent.change(composer, { target: { value: 'keep this draft' } });
    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));

    await flushMicrotasks();

    expect(onStatusNotice).toHaveBeenCalledWith(
      'Previous send already delivered. No duplicate was posted.'
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Previous send already delivered. No duplicate was posted.'
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(composer).toHaveValue('keep this draft');
  });

  it('announces send errors from retry-safe failures and thrown send exceptions', async () => {
    const onStatusNotice = vi.fn();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: 'Ready to play',
          isOnline: true,
          lastSeenAt: '2026-04-06T20:00:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      kind: 'success',
      thread: {
        friendId: 'friend-1',
        messages: [],
        threadId: 'thread-1'
      }
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        errorCode: 'DIRECT_MESSAGE_RATE_LIMITED',
        kind: 'error',
        message: 'You are sending messages too quickly.',
        retryAfterSeconds: 15,
        retryable: true
      })
      .mockRejectedValueOnce(new Error('offline'));

    render(
      <FriendsDirectMessagesPage
        loadFriends={loadFriends}
        loadThread={loadThread}
        onStatusNotice={onStatusNotice}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await flushMicrotasks();
    fireEvent.click(screen.getByRole('button', { name: /open taylor/i }));
    await flushMicrotasks();

    const composer = screen.getByLabelText(/^message$/i);
    fireEvent.change(composer, { target: { value: 'retry this draft' } });
    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));

    await flushMicrotasks();

    expect(onStatusNotice).toHaveBeenNthCalledWith(1, 'You are sending messages too quickly.');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'You are sending messages too quickly.'
    );
    expect(composer).toHaveValue('retry this draft');

    fireEvent.click(screen.getByRole('button', { name: /^send$/i }));
    await flushMicrotasks();

    expect(onStatusNotice).toHaveBeenNthCalledWith(
      2,
      'Direct messages are unavailable right now.'
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Direct messages are unavailable right now.'
    );
    expect(composer).toHaveValue('retry this draft');
  });
});
