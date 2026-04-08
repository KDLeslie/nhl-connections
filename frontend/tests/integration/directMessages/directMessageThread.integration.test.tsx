/* Purpose: Verify the UC-24 direct-message page loads threads, hides and reopens locally, and handles send edge cases. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FriendsDirectMessagesPage } from '../../../src/pages/FriendsDirectMessagesPage';
import { createDirectMessageRealtimeClient } from '../../../src/services/directMessages/directMessageRealtimeClient';

function createDeferredPromise<T>() {
  let resolvePromise: (value: T) => void = () => {};
  let rejectPromise: (reason?: unknown) => void = () => {};
  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  return {
    promise,
    reject: rejectPromise,
    resolve: resolvePromise
  };
}

describe('FriendsDirectMessagesPage', () => {
  it('shows registered-only guidance when no registered session is available', () => {
    render(<FriendsDirectMessagesPage sessionContext={null} />);
    expect(screen.getByTestId('direct-messages-placeholder')).toHaveTextContent(/sign in with a registered account/i);
  });

  it('loads friends, opens a thread, hides it locally, and reopens it from the hidden section', async () => {
    const user = userEvent.setup();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: null,
          userId: 'friend-1',
          username: 'Casey'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn()
      .mockResolvedValueOnce({
        kind: 'success',
        thread: {
          friendId: 'friend-1',
          messages: [],
          threadId: 'thread-1'
        }
      })
      .mockResolvedValueOnce({
        kind: 'success',
        thread: {
          friendId: 'friend-1',
          messages: [],
          threadId: 'thread-1'
        }
      });
    const hideThread = vi.fn().mockResolvedValue({
      hidden: true,
      kind: 'success'
    });
    const onThreadOpened = vi.fn();

    render(
      <FriendsDirectMessagesPage
        hideThread={hideThread}
        loadFriends={loadFriends}
        loadThread={loadThread}
        onThreadOpened={onThreadOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open casey/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /open casey/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no messages yet/i);
    });
    expect(onThreadOpened).toHaveBeenCalledWith('friend-1');

    await user.click(screen.getByRole('button', { name: /hide conversation/i }));
    await waitFor(() => {
      expect(screen.getByText(/hidden conversations/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /reopen casey/i }));
    await waitFor(() => {
      expect(loadThread).toHaveBeenCalledTimes(2);
    });
  });

  it('keeps sending available after history failures and surfaces pending, duplicate, and blocked-send states', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(7000);
    const user = userEvent.setup();
    const eventClient = createDirectMessageRealtimeClient();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: null,
          isOnline: false,
          lastSeenAt: null,
          userId: 'friend-1',
          username: 'Morgan'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn().mockResolvedValue({
      errorCode: 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE',
      kind: 'error',
      message: 'Chat history unavailable.'
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        kind: 'success',
        message: {
          clientMessageId: 'dm-7000',
          content: 'offline hello',
          createdAt: '2026-03-16T20:00:00.000Z',
          deliveryState: 'pending_offline_delivery',
          messageId: 'message-1',
          recipientId: 'friend-1',
          senderId: 'account-1',
          threadId: 'thread-1'
        }
      })
      .mockResolvedValueOnce({
        clientMessageId: 'dm-7001',
        dedupeWindowSeconds: 600,
        existingMessageId: 'message-1',
        kind: 'duplicate',
        threadId: 'thread-1'
      })
      .mockResolvedValueOnce({
        errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
        kind: 'error',
        message: 'Only confirmed registered friends can exchange direct messages.'
      });

    render(
      <FriendsDirectMessagesPage
        eventClient={eventClient}
        loadFriends={loadFriends}
        loadThread={loadThread}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open morgan/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /open morgan/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/chat history unavailable/i);
    });

    await user.type(screen.getByLabelText(/message/i), 'offline hello');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByText('offline hello')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/pending delivery/i);
    });

    await user.type(screen.getByLabelText(/message/i), 'duplicate attempt');
    await user.click(screen.getByRole('button', { name: /^send$/i }));
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no duplicate was posted/i);
    });

    await user.clear(screen.getByLabelText(/message/i));
    await user.type(screen.getByLabelText(/message/i), 'blocked send');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/confirmed registered friends/i);
    });
  });

  it('surfaces generic thread-load errors and unavailable-thread fetch failures', async () => {
    const user = userEvent.setup();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: null,
          userId: 'friend-1',
          username: 'Riley'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const loadThread = vi.fn()
      .mockResolvedValueOnce({
        errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
        kind: 'error',
        message: 'You can no longer message this friend.'
      })
      .mockRejectedValueOnce(new Error('offline'));

    render(
      <FriendsDirectMessagesPage
        loadFriends={loadFriends}
        loadThread={loadThread}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open riley/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /open riley/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/no longer message this friend/i);
    });
    expect(screen.queryByText(/chat history unavailable\. you can still send a message\./i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open riley/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/direct messages are unavailable right now/i);
    });
    expect(screen.queryByText(/loading conversation/i)).not.toBeInTheDocument();
    expect(loadThread).toHaveBeenCalledTimes(2);
  });

  it('ignores late friend-list responses after the page leaves a registered session', async () => {
    const successfulLoad = createDeferredPromise<{
      friends: Array<{
        activity: null;
        isOnline: boolean;
        lastSeenAt: null;
        userId: string;
        username: string;
      }>;
      incomingRequests: [];
      kind: 'success';
      outgoingRequests: [];
    }>();
    const failedLoad = createDeferredPromise<never>();
    const loadFriends = vi.fn()
      .mockReturnValueOnce(successfulLoad.promise)
      .mockReturnValueOnce(failedLoad.promise);

    const { rerender } = render(
      <FriendsDirectMessagesPage
        loadFriends={loadFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(loadFriends).toHaveBeenCalledTimes(1);
    });

    rerender(<FriendsDirectMessagesPage loadFriends={loadFriends} sessionContext={null} />);
    successfulLoad.resolve({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: null,
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('direct-messages-placeholder')).toBeInTheDocument();

    rerender(
      <FriendsDirectMessagesPage
        loadFriends={loadFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );
    await waitFor(() => {
      expect(loadFriends).toHaveBeenCalledTimes(2);
    });

    rerender(<FriendsDirectMessagesPage loadFriends={loadFriends} sessionContext={null} />);
    failedLoad.reject(new Error('offline'));

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId('direct-messages-placeholder')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('surfaces empty, failed, and unavailable friend-list states for registered users', async () => {
    const emptyLoadFriends = vi.fn().mockResolvedValue({
      friends: [],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });
    const errorLoadFriends = vi.fn().mockResolvedValue({
      kind: 'error',
      message: 'Friends are temporarily unavailable.'
    });
    const rejectedLoadFriends = vi.fn().mockRejectedValue(new Error('offline'));

    const { rerender } = render(
      <FriendsDirectMessagesPage
        loadFriends={emptyLoadFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/add friends to start messaging/i)).toBeInTheDocument();
    });

    rerender(
      <FriendsDirectMessagesPage
        loadFriends={errorLoadFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/friends are temporarily unavailable/i);
    });

    rerender(
      <FriendsDirectMessagesPage
        loadFriends={rejectedLoadFriends}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/direct messages are unavailable right now/i);
    });
  });

  it('merges realtime deliveries, handles hide failures, and keeps online sends out of the pending state', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(9000);
    const user = userEvent.setup();
    const eventClient = createDirectMessageRealtimeClient();
    const loadFriends = vi.fn().mockResolvedValue({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: null,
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
        messages: [
          {
            clientMessageId: 'existing-2',
            content: 'Same timestamp peer',
            createdAt: '2026-03-16T19:59:00.000Z',
            deliveryState: 'delivered_online',
            messageId: 'message-2',
            recipientId: 'account-1',
            senderId: 'friend-1',
            threadId: 'thread-1'
          },
          {
            clientMessageId: 'existing-1',
            content: 'Existing message',
            createdAt: '2026-03-16T19:59:00.000Z',
            deliveryState: 'delivered_online',
            messageId: 'message-1',
            recipientId: 'account-1',
            senderId: 'friend-1',
            threadId: 'thread-1'
          }
        ],
        threadId: 'thread-1'
      }
    });
    const hideThread = vi.fn().mockResolvedValue({
      errorCode: 'DIRECT_MESSAGE_FORBIDDEN',
      kind: 'error',
      message: 'You can no longer hide this thread.'
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        kind: 'success',
        message: {
          clientMessageId: 'dm-9000',
          content: 'online hello',
          createdAt: '2026-03-16T20:00:00.000Z',
          deliveryState: 'delivered_online',
          messageId: 'message-2',
          recipientId: 'friend-1',
          senderId: 'account-1',
          threadId: 'thread-1'
        }
      })
      .mockRejectedValueOnce(new Error('offline'));

    render(
      <FriendsDirectMessagesPage
        eventClient={eventClient}
        hideThread={hideThread}
        loadFriends={loadFriends}
        loadThread={loadThread}
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open taylor/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /open taylor/i }));
    await waitFor(() => {
      expect(screen.getByText('Existing message')).toBeInTheDocument();
    });
    expect(screen.getByText('Same timestamp peer')).toBeInTheDocument();

    await act(async () => {
      eventClient.publish({
        messageId: 'message-pending-1',
        recipientId: 'account-1',
        threadId: 'thread-1',
        type: 'dm.delivery.pending'
      });
    });
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/pending delivery/i);
    });

    await act(async () => {
      eventClient.publish({
        hiddenLocally: true,
        threadId: 'thread-1',
        type: 'dm.thread.hidden'
      });
      eventClient.publish({
        hiddenLocally: true,
        threadId: 'thread-1',
        type: 'dm.thread.hidden'
      });
      eventClient.publish({
        message: {
          clientMessageId: 'incoming-after-hidden',
          content: 'Late after hide',
          createdAt: '2026-03-16T20:00:10.000Z',
          deliveryState: 'delivered_online',
          messageId: 'message-after-hidden',
          recipientId: 'account-1',
          senderId: 'friend-1',
          threadId: 'thread-1'
        },
        threadId: 'thread-1',
        type: 'dm.message.received'
      });
    });
    await waitFor(() => {
      expect(screen.getByText(/hidden conversations/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('Late after hide')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reopen taylor/i }));
    await waitFor(() => {
      expect(screen.getByText('Existing message')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        message: {
          clientMessageId: 'other-thread',
          content: 'Ignore me',
          createdAt: '2026-03-16T20:00:30.000Z',
          deliveryState: 'delivered_online',
          messageId: 'message-ignore',
          recipientId: 'account-1',
          senderId: 'friend-2',
          threadId: 'thread-2'
        },
        threadId: 'thread-2',
        type: 'dm.message.received'
      });
    });
    expect(screen.queryByText('Ignore me')).not.toBeInTheDocument();

    await act(async () => {
      eventClient.publish({
        message: {
          clientMessageId: 'incoming-1',
          content: 'Incoming hello',
          createdAt: '2026-03-16T20:00:15.000Z',
          deliveryState: 'delivered_online',
          messageId: 'message-3',
          recipientId: 'account-1',
          senderId: 'friend-1',
          threadId: 'thread-1'
        },
        threadId: 'thread-1',
        type: 'dm.message.received'
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Incoming hello')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        hiddenLocally: false,
        threadId: 'thread-1',
        type: 'dm.thread.hidden'
      });
    });
    expect(screen.queryByText(/hidden conversations/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /hide conversation/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/no longer hide this thread/i);
    });

    await user.clear(screen.getByLabelText(/message/i));
    await user.type(screen.getByLabelText(/message/i), 'online hello');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByText('online hello')).toBeInTheDocument();
    });
    expect(screen.queryByText(/pending delivery/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/message/i), 'throw now');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable right now/i);
    });
  });
});
