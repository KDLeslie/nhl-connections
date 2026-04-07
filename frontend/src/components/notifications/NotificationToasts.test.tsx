/* Purpose: Verify transient notification toasts render, route actions, and self-dismiss on a timer. */
import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationToasts } from './NotificationToasts';

describe('NotificationToasts', () => {
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('renders notification toasts and forwards their click handlers', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onDismiss = vi.fn();

    render(
      <NotificationToasts
        items={[
          {
            actionLabel: 'Open friends',
            createdAt: '2026-04-06T21:00:00.000Z',
            id: 'private-lobby-invite:invite-1',
            kind: 'private_lobby_invite',
            message: 'Avery invited you to join a private lobby.',
            title: 'Private lobby invite'
          }
        ]}
        onAction={onAction}
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByTestId('notification-toasts')).toBeInTheDocument();
    expect(screen.getByText(/avery invited you to join a private lobby/i)).toBeInTheDocument();

    await user.click(screen.getByTestId('notification-toast-action-private-lobby-invite:invite-1'));
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'private-lobby-invite:invite-1',
        kind: 'private_lobby_invite'
      })
    );

    await user.click(screen.getByTestId('notification-toast-dismiss-private-lobby-invite:invite-1'));
    expect(onDismiss).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'private-lobby-invite:invite-1'
      })
    );
  });

  it('auto-dismisses toasts after the configured duration', async () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();

    render(
      <NotificationToasts
        durationMs={3000}
        items={[
          {
            actionLabel: 'Open chat',
            createdAt: '2026-04-06T21:00:00.000Z',
            friendUserId: 'friend-99',
            id: 'direct-message:99',
            kind: 'direct_message',
            message: 'Taylor: Ready?',
            title: 'New message'
          }
        ]}
        onDismiss={onDismiss}
      />
    );

    await act(async () => {
      vi.advanceTimersByTime(3000);
    });

    expect(onDismiss).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'direct-message:99'
      })
    );
  });
});
