/* Purpose: Verify the shared notifications tray renders counts, empty state, and item actions. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NotificationsTray } from './NotificationsTray';

describe('NotificationsTray', () => {
  it('renders an empty panel when opened without notifications', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();

    const { rerender } = render(<NotificationsTray isOpen={false} items={[]} onToggle={onToggle} />);

    expect(screen.queryByRole('dialog', { name: /notifications panel/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /notifications/i }));
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(<NotificationsTray isOpen items={[]} onToggle={onToggle} />);
    expect(screen.getByRole('dialog', { name: /notifications panel/i })).toBeInTheDocument();
    expect(screen.getByText(/no notifications right now/i)).toBeInTheDocument();
  });

  it('renders notification items and forwards their action callbacks', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onDismiss = vi.fn();

    render(
      <NotificationsTray
        isOpen
        items={[
          {
            actionLabel: 'Open chat',
            createdAt: '2026-04-06T20:00:00.000Z',
            friendUserId: 'friend-1',
            id: 'direct-message:1',
            kind: 'direct_message',
            message: 'Taylor: Want to queue?',
            title: 'New message'
          },
          {
            actionLabel: 'Open friends',
            createdAt: '2026-04-06T19:00:00.000Z',
            id: 'friend-request:1',
            kind: 'friend_request',
            message: 'Jordan sent you a friend request.',
            title: 'Friend request'
          }
        ]}
        onAction={onAction}
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByTestId('notifications-count')).toHaveTextContent('2');
    expect(screen.getByText(/taylor: want to queue/i)).toBeInTheDocument();
    expect(screen.getByText(/jordan sent you a friend request/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /open chat/i }));
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'direct-message:1',
        kind: 'direct_message'
      })
    );

    await user.click(screen.getAllByRole('button', { name: /dismiss/i })[0]);
    expect(onDismiss).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'direct-message:1'
      })
    );
  });
});
