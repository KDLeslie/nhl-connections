/* Purpose: Verify the UC-24 thread panel renders loading, empty, and populated conversation states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DirectMessageThreadPanel } from './DirectMessageThreadPanel';

describe('DirectMessageThreadPanel', () => {
  it('renders loading and empty states with the composer still available', () => {
    const { rerender } = render(
      <DirectMessageThreadPanel
        friendName="Casey"
        isLoading
        messages={[]}
        onSend={async () => undefined}
      />
    );

    expect(screen.getByText(/loading conversation/i)).toBeInTheDocument();

    rerender(
      <DirectMessageThreadPanel
        friendName="Casey"
        messages={[]}
        onSend={async () => undefined}
      />
    );

    expect(screen.getByText(/no messages yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^send$/i })).toBeInTheDocument();
  });

  it('renders messages and forwards the hide action', async () => {
    const user = userEvent.setup();
    const onHideThread = vi.fn();

    render(
      <DirectMessageThreadPanel
        errorMessage="Blocked recipient."
        friendName="Morgan"
        messages={[
          {
            clientMessageId: 'dm-1',
            content: 'See you soon',
            createdAt: '2026-03-16T20:00:00.000Z',
            deliveryState: 'delivered_online',
            messageId: 'message-1',
            recipientId: 'friend-1',
            senderId: 'sender-1',
            threadId: 'thread-1'
          }
        ]}
        onHideThread={onHideThread}
        onSend={async () => undefined}
        statusMessage="Conversation ready."
      />
    );

    expect(screen.getByText('See you soon')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/conversation ready/i);
    expect(screen.getByRole('alert')).toHaveTextContent(/blocked recipient/i);

    await user.click(screen.getByRole('button', { name: /hide conversation/i }));
    expect(onHideThread).toHaveBeenCalledTimes(1);
  });
});

