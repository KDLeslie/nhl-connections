/* Purpose: Verify shared lobby-chat panels stay in sync through the local realtime event client. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LobbyChatPanel } from '../../src/components/lobby-chat/LobbyChatPanel/LobbyChatPanel';
import { createLobbyChatEventsClient } from '../../src/services/lobbyChat/lobbyChatClient';

describe('LobbyChatPanel integration', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shares optimistic realtime delivery and locked-state transitions across lobby participants', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(7777);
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
        clientMessageId: 'chat-7777',
        content: 'shared hello',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      }
    });

    render(
      <>
        <LobbyChatPanel
          eventClient={eventClient}
          loadHistory={loadHistory}
          lobbyId="LOBBY123"
          sendMessage={sendMessage}
          sessionContext={{
            playerType: 'registered_user',
            sessionId: 'session-host'
          }}
        />
        <LobbyChatPanel
          eventClient={eventClient}
          loadHistory={loadHistory}
          lobbyId="LOBBY123"
          sendMessage={sendMessage}
          sessionContext={{
            guestSessionId: 'guest-1',
            playerType: 'guest_user'
          }}
        />
      </>
    );

    await waitFor(() => {
      expect(loadHistory).toHaveBeenCalledTimes(2);
    });

    const textareas = screen.getAllByLabelText(/message/i);
    await user.type(textareas[0], 'shared hello');
    await user.click(screen.getAllByRole('button', { name: /^send$/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText('shared hello')).toHaveLength(2);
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
      expect(screen.getAllByText(/locked for this match/i)).toHaveLength(6);
    });
  });

  it('refreshes history so separate clients converge on delivered messages', async () => {
    const user = userEvent.setup();
    const storedMessages: Array<{
      clientMessageId: string;
      content: string;
      createdAt: string;
      deliverySequence: number;
      lobbyId: string;
      messageId: string;
      senderDisplayName: string;
      senderId: string;
    }> = [];
    const loadHistory = vi.fn().mockImplementation(async () => ({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [...storedMessages]
      },
      kind: 'success'
    }));
    const sendMessage = vi.fn().mockImplementation(async ({ clientMessageId, content }) => {
      const message = {
        clientMessageId,
        content,
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: storedMessages.length + 1,
        lobbyId: 'LOBBY123',
        messageId: `message-${storedMessages.length + 1}`,
        senderDisplayName: 'Host',
        senderId: 'account:host'
      };
      storedMessages.push(message);

      return {
        kind: 'success',
        message
      };
    });

    render(
      <>
        <LobbyChatPanel
          eventClient={createLobbyChatEventsClient()}
          historyRefreshIntervalMilliseconds={25}
          loadHistory={loadHistory}
          lobbyId="LOBBY123"
          sendMessage={sendMessage}
          sessionContext={{
            playerType: 'registered_user',
            sessionId: 'session-host'
          }}
        />
        <LobbyChatPanel
          eventClient={createLobbyChatEventsClient()}
          historyRefreshIntervalMilliseconds={25}
          loadHistory={loadHistory}
          lobbyId="LOBBY123"
          sendMessage={sendMessage}
          sessionContext={{
            guestSessionId: 'guest-1',
            playerType: 'guest_user'
          }}
        />
      </>
    );

    await waitFor(() => {
      expect(loadHistory).toHaveBeenCalledTimes(2);
    });

    const textareas = screen.getAllByLabelText(/message/i);
    await user.type(textareas[0], 'history sync hello');
    await user.click(screen.getAllByRole('button', { name: /^send$/i })[0]);

    await waitFor(() => {
      expect(screen.getAllByText('history sync hello')).toHaveLength(2);
    }, {
      timeout: 1000
    });
  });
});
