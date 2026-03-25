/* Purpose: Verify the integrated lobby-chat panel loads history, reacts to events, and supports reconnect resend UX. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLobbyChatEventsClient } from '../../../services/lobbyChat/lobbyChatClient';
import { LobbyChatPanel } from './LobbyChatPanel';

describe('LobbyChatPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows contextual guidance when the lobby or session is unavailable and blocks unauthenticated sends', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<LobbyChatPanel lobbyId={null} sessionContext={null} />);
    expect(screen.getByRole('status')).toHaveTextContent(/create or join a lobby/i);

    rerender(
      <LobbyChatPanel
        lobbyId="LOBBY123"
        sessionContext={null}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/sign in or start a guest session/i);

    await user.type(screen.getByLabelText(/message/i), 'hello without session');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/sign in or start a guest session/i);
    expect(screen.getByLabelText(/message/i)).toHaveValue('hello without session');
  });

  it('loads history, sends messages, and reacts to lock events from the local realtime client', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(9000);
    const user = userEvent.setup();
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });
    const sendMessage = vi.fn().mockResolvedValue({
      kind: 'success',
      message: {
        clientMessageId: 'chat-9000',
        content: 'hello panel',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      }
    });

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(loadHistory).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no messages yet/i);
    });

    await user.type(screen.getByLabelText(/message/i), 'hello panel');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByText('hello panel')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        chatState: 'locked',
        lobbyId: 'LOBBY123',
        message: 'Lobby chat is locked for this match.',
        type: 'lobby.chat.locked'
      });
    });

    await waitFor(() => {
      expect(screen.getAllByText(/locked for this match/i)).toHaveLength(3);
    });

    await act(async () => {
      eventClient.publish({
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [],
        type: 'lobby.chat.history'
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no messages yet/i);
    });
    expect(screen.getByRole('button', { name: /^send$/i })).not.toBeDisabled();
  });

  it('clears the empty-history status for populated loads and restores it for empty realtime refreshes', async () => {
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [
          {
            clientMessageId: 'chat-loaded',
            content: 'loaded immediately',
            createdAt: '2026-03-16T18:00:00.000Z',
            deliverySequence: 1,
            lobbyId: 'LOBBY123',
            messageId: 'message-loaded',
            senderDisplayName: 'Host',
            senderId: 'account:host'
          }
        ]
      },
      kind: 'success'
    });

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('loaded immediately')).toBeInTheDocument();
    });
    expect(screen.queryByText(/no messages yet/i)).not.toBeInTheDocument();

    await act(async () => {
      eventClient.publish({
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [],
        type: 'lobby.chat.history'
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no messages yet/i);
    });
    expect(screen.queryByText('loaded immediately')).not.toBeInTheDocument();
  });

  it('handles queued reconnect sends, duplicate suppression, and error-driven permission updates', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(3210);
    const user = userEvent.setup();
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        clientMessageId: 'chat-3210',
        kind: 'queued',
        queued: true
      })
      .mockResolvedValueOnce({
        kind: 'success',
        message: {
          clientMessageId: 'chat-3210',
          content: 'queued payload',
          createdAt: '2026-03-16T18:00:01.000Z',
          deliverySequence: 1,
          lobbyId: 'LOBBY123',
          messageId: 'message-queued',
          senderDisplayName: 'Host',
          senderId: 'account:host'
        }
      })
      .mockResolvedValueOnce({
        category: 'authorization',
        details: {
          permissionState: 'muted'
        },
        errorCode: 'CHAT_SEND_MUTED',
        kind: 'error',
        message: 'You are muted and cannot send lobby messages.',
        retryable: false
      });

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.type(screen.getByLabelText(/message/i), 'queued payload');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry queued send/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /retry queued send/i }));

    await waitFor(() => {
      expect(screen.getByText('queued payload')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        clientMessageId: 'chat-3210',
        existingMessageId: 'message-queued',
        lobbyId: 'LOBBY123',
        type: 'lobby.chat.duplicate_suppressed'
      });
    });
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no duplicate was posted/i);
    });

    await user.clear(screen.getByLabelText(/message/i));
    await user.type(screen.getByLabelText(/message/i), 'cannot send');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/muted/i);
    });
    expect(screen.getByRole('button', { name: /^send$/i })).toBeDisabled();
  });

  it('handles history failures, ignores unrelated events, and reacts to history plus locked error events', async () => {
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn()
      .mockResolvedValueOnce({
        category: 'authorization',
        details: {
          permissionState: 'banned'
        },
        errorCode: 'CHAT_HISTORY_FORBIDDEN',
        kind: 'error',
        message: 'You are banned from lobby chat.',
        retryable: false
      })
      .mockRejectedValueOnce(new Error('history offline'));

    const { rerender } = render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/banned from lobby chat/i);
    });
    expect(screen.getByRole('button', { name: /^send$/i })).toBeDisabled();

    rerender(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable right now/i);
    });

    await act(async () => {
      eventClient.publish({
        lobbyId: 'OTHER-LOBBY',
        message: {
          clientMessageId: 'chat-other',
          content: 'ignore me',
          createdAt: '2026-03-16T18:00:00.000Z',
          deliverySequence: 1,
          lobbyId: 'OTHER-LOBBY',
          messageId: 'message-other',
          senderDisplayName: 'Other',
          senderId: 'account:other'
        },
        type: 'lobby.chat.message'
      });
      eventClient.publish({
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [
          {
            clientMessageId: 'chat-1',
            content: 'loaded from event',
            createdAt: '2026-03-16T18:00:00.000Z',
            deliverySequence: 1,
            lobbyId: 'LOBBY123',
            messageId: 'message-1',
            senderDisplayName: 'Host',
            senderId: 'account:host'
          }
        ],
        type: 'lobby.chat.history'
      });
      eventClient.publish({
        error: {
          category: 'rate_limit',
          cooldownEndsAt: '2026-03-16T18:00:15.000Z',
          errorCode: 'CHAT_RATE_LIMITED',
          message: 'Slow down. Try again in 15s.',
          retryAfterSeconds: 15,
          retryable: true
        },
        lobbyId: 'LOBBY123',
        requestType: 'send',
        type: 'lobby.chat.error'
      });
      eventClient.publish({
        error: {
          category: 'availability',
          errorCode: 'CHAT_LOCKED',
          message: 'Lobby chat is locked for this match.',
          retryable: false
        },
        lobbyId: 'LOBBY123',
        requestType: 'send',
        type: 'lobby.chat.error'
      });
    });

    await waitFor(() => {
      expect(screen.queryByText('ignore me')).not.toBeInTheDocument();
      expect(screen.getByText('loaded from event')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/locked for this match/i);
      expect(screen.getByRole('alert')).toHaveTextContent(/locked for this match/i);
    });
  });

  it('applies banned error events and ignores late rejected history requests after unmount', async () => {
    const eventClient = createLobbyChatEventsClient();
    let rejectHistory: ((reason?: unknown) => void) | undefined;
    const loadHistory = vi.fn().mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectHistory = reject;
        })
    );

    const { unmount } = render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await act(async () => {
      eventClient.publish({
        error: {
          category: 'authorization',
          details: {
            permissionState: 'banned'
          },
          errorCode: 'CHAT_HISTORY_FORBIDDEN',
          message: 'You are banned from lobby chat.',
          retryable: false
        },
        lobbyId: 'LOBBY123',
        requestType: 'history',
        type: 'lobby.chat.error'
      });
    });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/banned from lobby chat/i);
    });
    expect(screen.getByRole('button', { name: /^send$/i })).toBeDisabled();

    unmount();

    await act(async () => {
      rejectHistory?.(new Error('late history failure'));
      await Promise.resolve();
    });
  });

  it('defaults history error permissions to allowed and ignores late successful history loads after unmount', async () => {
    const initialLoadHistory = vi.fn().mockResolvedValue({
      category: 'dependency',
      errorCode: 'CHAT_HISTORY_UNAVAILABLE',
      kind: 'error',
      message: 'Recent lobby chat is unavailable right now.',
      retryable: true
    });

    const { rerender, unmount } = render(
      <LobbyChatPanel
        loadHistory={initialLoadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/recent lobby chat is unavailable right now/i);
    });
    expect(screen.getByRole('button', { name: /^send$/i })).not.toBeDisabled();

    let resolveHistory:
      | ((value: {
          history: {
            historyLimit: number;
            lobbyId: string;
            messages: Array<{
              clientMessageId: string;
              content: string;
              createdAt: string;
              deliverySequence: number;
              lobbyId: string;
              messageId: string;
              senderDisplayName: string;
              senderId: string;
            }>;
          };
          kind: 'success';
        }) => void)
      | undefined;
    const pendingLoadHistory = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveHistory = resolve;
        })
    );

    rerender(
      <LobbyChatPanel
        loadHistory={pendingLoadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(pendingLoadHistory).toHaveBeenCalled();
    });

    unmount();

    await act(async () => {
      resolveHistory?.({
        history: {
          historyLimit: 50,
          lobbyId: 'LOBBY123',
          messages: [
            {
              clientMessageId: 'chat-late',
              content: 'late success',
              createdAt: '2026-03-16T18:00:00.000Z',
              deliverySequence: 1,
              lobbyId: 'LOBBY123',
              messageId: 'message-late',
              senderDisplayName: 'Host',
              senderId: 'account:host'
            }
          ]
        },
        kind: 'success'
      });
      await Promise.resolve();
    });
  });

  it('clears the scheduled history refresh when unmounted after a successful load', async () => {
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout').mockImplementation(
      (() => 123) as unknown as typeof window.setTimeout
    );
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });

    const { unmount } = render(
      <LobbyChatPanel
        historyRefreshIntervalMilliseconds={25}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(loadHistory).toHaveBeenCalledTimes(1);
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 25);

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledWith(123);
  });

  it('handles duplicate sends and unavailable send failures without clearing the draft', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(4567);
    const user = userEvent.setup();
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        clientMessageId: 'chat-4567',
        existingMessage: {
          clientMessageId: 'chat-4567',
          content: 'already there',
          createdAt: '2026-03-16T18:00:00.000Z',
          deliverySequence: 1,
          lobbyId: 'LOBBY123',
          messageId: 'message-duplicate',
          senderDisplayName: 'Host',
          senderId: 'account:host'
        },
        kind: 'duplicate'
      })
      .mockRejectedValueOnce(new Error('send offline'));

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.type(screen.getByLabelText(/message/i), 'already there');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no duplicate was posted/i);
    });
    expect(screen.queryByText('already there')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/message/i));
    await user.type(screen.getByLabelText(/message/i), 'retry after outage');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable right now/i);
    });
    expect(screen.getByLabelText(/message/i)).toHaveValue('retry after outage');
  });

  it('handles queued resend duplicate, error, and thrown retry flows', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(6543);
    const user = userEvent.setup();
    const eventClient = createLobbyChatEventsClient();
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: []
      },
      kind: 'success'
    });
    const sendMessage = vi.fn()
      .mockResolvedValueOnce({
        clientMessageId: 'chat-6543',
        kind: 'queued',
        queued: true
      })
      .mockResolvedValueOnce({
        clientMessageId: 'chat-6543',
        existingMessage: {
          clientMessageId: 'chat-6543',
          content: 'queued duplicate',
          createdAt: '2026-03-16T18:00:00.000Z',
          deliverySequence: 1,
          lobbyId: 'LOBBY123',
          messageId: 'message-queued',
          senderDisplayName: 'Host',
          senderId: 'account:host'
        },
        kind: 'duplicate'
      })
      .mockResolvedValueOnce({
        clientMessageId: 'chat-6544',
        kind: 'queued',
        queued: true
      })
      .mockResolvedValueOnce({
        category: 'rate_limit',
        cooldownEndsAt: '2026-03-16T18:00:15.000Z',
        errorCode: 'CHAT_RATE_LIMITED',
        kind: 'error',
        message: 'Slow down. Try again in 15s.',
        retryAfterSeconds: 15,
        retryable: true
      })
      .mockRejectedValueOnce(new Error('retry offline'));

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sendMessage={sendMessage}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await user.type(screen.getByLabelText(/message/i), 'queued duplicate');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry queued send/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /retry queued send/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/no duplicate was posted/i);
    });
    expect(screen.queryByRole('button', { name: /retry queued send/i })).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/message/i));
    await user.type(screen.getByLabelText(/message/i), 'queued error');
    await user.click(screen.getByRole('button', { name: /^send$/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry queued send/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /retry queued send/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/slow down/i);
    });
    expect(screen.getByText(/cooldown active/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /retry queued send/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unavailable right now/i);
    });
  });

  it('treats equivalent realtime payloads as no-ops and updates when message fields change', async () => {
    const eventClient = createLobbyChatEventsClient();
    const initialMessage = {
      clientMessageId: 'chat-1',
      content: 'baseline content',
      createdAt: '2026-03-16T18:00:00.000Z',
      deliverySequence: 1,
      lobbyId: 'LOBBY123',
      messageId: 'message-1',
      senderDisplayName: 'Host',
      senderId: 'account:host'
    };
    const loadHistory = vi.fn().mockResolvedValue({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [initialMessage]
      },
      kind: 'success'
    });

    render(
      <LobbyChatPanel
        eventClient={eventClient}
        loadHistory={loadHistory}
        lobbyId="LOBBY123"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('baseline content')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        lobbyId: 'LOBBY123',
        message: initialMessage,
        type: 'lobby.chat.message'
      });
    });
    expect(screen.getAllByText('baseline content')).toHaveLength(1);

    await act(async () => {
      eventClient.publish({
        lobbyId: 'LOBBY123',
        message: {
          ...initialMessage,
          content: 'edited content'
        },
        type: 'lobby.chat.message'
      });
    });
    await waitFor(() => {
      expect(screen.getByText('edited content')).toBeInTheDocument();
    });

    await act(async () => {
      eventClient.publish({
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [
          {
            ...initialMessage,
            content: 'edited content'
          }
        ],
        type: 'lobby.chat.history'
      });
    });

    await waitFor(() => {
      expect(screen.getByText('edited content')).toBeInTheDocument();
    });
  });
});
