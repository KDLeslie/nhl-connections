/* Purpose: Verify the UC-19 invite-friends panel handles loading, selection, disabled states, and status feedback. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { InviteableLobbyFriend } from '../../types/lobby';
import { InviteFriends } from './InviteFriends';

function createFriends(): InviteableLobbyFriend[] {
  return [
    {
      activeInviteStatus: null,
      displayName: 'Online Friend',
      inviteState: 'available' as const,
      lastSeenAt: '2026-03-15T18:00:00.000Z',
      onlineStatus: 'online' as const,
      playerId: 'account-online'
    },
    {
      activeInviteStatus: 'failed',
      displayName: 'Retry Friend',
      inviteState: 'retry_available' as const,
      lastSeenAt: '2026-03-15T17:45:00.000Z',
      onlineStatus: 'online' as const,
      playerId: 'account-retry'
    },
    {
      activeInviteStatus: 'pending',
      displayName: 'Queued Friend',
      inviteState: 'already_invited' as const,
      lastSeenAt: '2026-03-15T17:00:00.000Z',
      onlineStatus: 'offline' as const,
      playerId: 'account-pending'
    },
    {
      activeInviteStatus: null,
      displayName: 'Lobby Member',
      inviteState: 'already_in_lobby' as const,
      lastSeenAt: '2026-03-15T18:00:00.000Z',
      onlineStatus: 'online' as const,
      playerId: 'account-member'
    }
  ];
}

describe('InviteFriends', () => {
  it('renders loading and empty states', () => {
    const { rerender } = render(<InviteFriends friends={[]} isLoading />);

    expect(screen.getByText(/loading friend presence/i)).toBeInTheDocument();

    rerender(<InviteFriends errorMessage="Friends are still syncing." friends={[]} isLoading />);
    expect(screen.getByRole('alert')).toHaveTextContent('Friends are still syncing.');

    rerender(<InviteFriends friends={[]} />);
    expect(screen.getByText(/no registered friends are available/i)).toBeInTheDocument();

    rerender(
      <InviteFriends
        friends={[
          {
            activeInviteStatus: null,
            displayName: 'Offline Available Friend',
            inviteState: 'available' as const,
            lastSeenAt: '2026-03-15T16:00:00.000Z',
            onlineStatus: 'offline' as const,
            playerId: 'account-offline-available'
          }
        ]}
      />
    );
    expect(screen.getByText(/offline, invite will queue/i)).toBeInTheDocument();
  });

  it('allows selecting inviteable friends, disables non-inviteable ones, and clears selection after success', async () => {
    const user = userEvent.setup();
    const onInvite = vi.fn();
    const { rerender } = render(
      <InviteFriends
        friends={createFriends()}
        onInvite={onInvite}
      />
    );

    const onlineFriendCheckbox = screen.getByRole('checkbox', {
      name: /select online friend/i
    });
    const retryFriendCheckbox = screen.getByRole('checkbox', {
      name: /select retry friend/i
    });
    const queuedFriendCheckbox = screen.getByRole('checkbox', {
      name: /select queued friend/i
    });

    expect(queuedFriendCheckbox).toBeDisabled();
    expect(screen.getByRole('button', { name: /send invites/i })).toBeDisabled();

    await user.click(onlineFriendCheckbox);
    await user.click(retryFriendCheckbox);
    expect(screen.getByRole('button', { name: /send invites/i })).toBeEnabled();
    await user.click(onlineFriendCheckbox);
    expect(screen.getByRole('button', { name: /send invites/i })).toBeEnabled();
    await user.click(retryFriendCheckbox);
    expect(screen.getByRole('button', { name: /send invites/i })).toBeDisabled();

    await user.click(onlineFriendCheckbox);
    await user.click(retryFriendCheckbox);
    expect(screen.getByRole('button', { name: /send invites/i })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: /send invites/i }));
    expect(onInvite).toHaveBeenCalledWith(['account-online', 'account-retry']);

    rerender(
      <InviteFriends
        friends={createFriends()}
        inviteStatuses={[
          {
            deliveryChannel: 'in_app',
            expiresAt: '2026-03-16T18:00:00.000Z',
            friendId: 'account-online',
            inviteId: 'invite-online',
            status: 'delivered'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            friendId: 'account-retry',
            inviteId: 'invite-retry',
            status: 'failed'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            friendId: 'account-pending',
            inviteId: 'invite-pending',
            status: 'pending'
          }
        ]}
        onInvite={onInvite}
      />
    );

    expect(onlineFriendCheckbox).not.toBeChecked();
    expect(retryFriendCheckbox).not.toBeChecked();
    expect(screen.getByText(/invite delivered/i)).toBeInTheDocument();
    expect(screen.getByText(/delivery failed\. retry available/i)).toBeInTheDocument();
    expect(screen.getByText(/queued until the friend logs back in/i)).toBeInTheDocument();
  });

  it('shows alert messaging and disables submission while invites are in flight', () => {
    render(
      <InviteFriends
        errorMessage="Notification delivery is cooling down."
        friends={createFriends()}
        isSubmitting
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Notification delivery is cooling down.');
    expect(screen.getByRole('button', { name: /sending invites/i })).toBeDisabled();
  });

  it('switches to spectator-specific wording when the live match is inviting watchers instead of players', () => {
    render(
      <InviteFriends
        friends={[
          ...createFriends(),
          {
            activeInviteStatus: null,
            displayName: 'Online Spectator Friend',
            inviteState: 'available' as const,
            lastSeenAt: '2026-03-15T18:00:00.000Z',
            onlineStatus: 'online' as const,
            playerId: 'account-online-spectator'
          },
          {
            activeInviteStatus: null,
            displayName: 'Already Invited Spectator',
            inviteState: 'already_invited' as const,
            lastSeenAt: '2026-03-15T18:00:00.000Z',
            onlineStatus: 'online' as const,
            playerId: 'account-already-invited-spectator'
          }
        ]}
        inviteStatuses={[
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            friendId: 'account-online',
            inviteId: 'invite-online-spectator',
            status: 'delivered'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            friendId: 'account-pending',
            inviteId: 'invite-pending',
            status: 'pending'
          }
        ]}
        mode="spectator"
      />
    );

    expect(screen.getByRole('heading', { name: /invite spectators/i })).toBeInTheDocument();
    expect(
      screen.getByText(/spectators do not take player slots/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send spectator invites/i })).toBeInTheDocument();
    expect(
      screen.getByText(/online now\. they can start watching right away\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/invite already sent\. opening it will watch the live match\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/spectator invite delivered\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/queued until the friend logs back in to spectate\./i)
    ).toBeInTheDocument();
  });

  it('uses spectator-specific offline queue messaging for available offline friends', () => {
    render(
      <InviteFriends
        friends={[
          {
            activeInviteStatus: null,
            displayName: 'Offline Spectator Friend',
            inviteState: 'available' as const,
            lastSeenAt: '2026-03-15T16:00:00.000Z',
            onlineStatus: 'offline' as const,
            playerId: 'account-offline-spectator'
          }
        ]}
        mode="spectator"
      />
    );

    expect(screen.getByText(/offline, spectator invite will queue\./i)).toBeInTheDocument();
  });
});
