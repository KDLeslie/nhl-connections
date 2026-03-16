/* Purpose: Verify the lobby-chat history view renders ordered messages and the read-only lock banner. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LobbyChatHistory } from './LobbyChatHistory';

describe('LobbyChatHistory', () => {
  it('renders an empty state when no messages are available', () => {
    render(<LobbyChatHistory />);

    expect(screen.getByText(/no lobby messages yet/i)).toBeInTheDocument();
  });

  it('sorts messages by delivery sequence and shows the locked banner', () => {
    render(
      <LobbyChatHistory
        isLocked
        messages={[
          {
            clientMessageId: 'chat-2',
            content: 'second',
            createdAt: '2026-03-16T18:00:01.000Z',
            deliverySequence: 2,
            lobbyId: 'LOBBY123',
            messageId: 'message-2',
            senderDisplayName: 'Guest',
            senderId: 'guest:1'
          },
          {
            clientMessageId: 'chat-1',
            content: 'first',
            createdAt: '2026-03-16T18:00:00.000Z',
            deliverySequence: 1,
            lobbyId: 'LOBBY123',
            messageId: 'message-1',
            senderDisplayName: 'Host',
            senderId: 'account:host'
          }
        ]}
      />
    );

    expect(screen.getByText(/locked for this match/i)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('first');
    expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('second');
  });
});
