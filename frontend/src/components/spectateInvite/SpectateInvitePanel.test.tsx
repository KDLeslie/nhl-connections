/* Purpose: Verify the UC-20 spectate invite panel handles loading, selection, disabled states, and delivery feedback. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SpectateInviteableFriend } from '../../types/spectate';
import { SpectateInvitePanel } from './SpectateInvitePanel';

function createFriends(): SpectateInviteableFriend[] {
  return [
    {
      activeInviteStatus: null,
      displayName: 'Online Friend',
      inviteState: 'available' as const,
      isOnline: true,
      lastSeenAt: '2026-03-24T18:00:00.000Z',
      userId: 'account-online'
    },
    {
      activeInviteStatus: 'failed',
      displayName: 'Retry Friend',
      inviteState: 'retry_available' as const,
      isOnline: true,
      lastSeenAt: '2026-03-24T17:45:00.000Z',
      userId: 'account-retry'
    },
    {
      activeInviteStatus: 'queued',
      displayName: 'Queued Friend',
      inviteState: 'already_invited' as const,
      isOnline: false,
      lastSeenAt: '2026-03-24T17:15:00.000Z',
      userId: 'account-pending'
    },
    {
      activeInviteStatus: null,
      displayName: 'Spectator Friend',
      inviteState: 'already_spectating' as const,
      isOnline: true,
      lastSeenAt: '2026-03-24T17:50:00.000Z',
      userId: 'account-spectator'
    }
  ];
}

describe('SpectateInvitePanel', () => {
  it('renders loading and empty states', () => {
    const { rerender } = render(<SpectateInvitePanel friends={[]} isLoading />);

    expect(screen.getByText(/loading spectator friend presence/i)).toBeInTheDocument();

    rerender(
      <SpectateInvitePanel
        errorMessage="Friend presence is still syncing."
        friends={[]}
        isLoading
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Friend presence is still syncing.');

    rerender(<SpectateInvitePanel friends={[]} />);
    expect(screen.getByText(/no friends are currently available to invite as spectators/i)).toBeInTheDocument();
    rerender(<SpectateInvitePanel errorMessage="No friends are synced yet." friends={[]} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No friends are synced yet.');

    rerender(
      <SpectateInvitePanel
        friends={[
          {
            activeInviteStatus: null,
            displayName: 'Offline Friend',
            inviteState: 'available' as const,
            isOnline: false,
            lastSeenAt: '2026-03-24T17:00:00.000Z',
            userId: 'account-offline'
          }
        ]}
      />
    );
    expect(screen.getByText(/offline, invite will queue/i)).toBeInTheDocument();
  });

  it('allows selecting inviteable friends, disables blocked rows, and clears selection after invite updates', async () => {
    const user = userEvent.setup();
    const onInvite = vi.fn();
    const { rerender } = render(
      <SpectateInvitePanel
        friends={createFriends()}
        onInvite={onInvite}
      />
    );

    const onlineCheckbox = screen.getByRole('checkbox', {
      name: /select online friend/i
    });
    const retryCheckbox = screen.getByRole('checkbox', {
      name: /select retry friend/i
    });
    const queuedCheckbox = screen.getByRole('checkbox', {
      name: /select queued friend/i
    });
    const spectatorCheckbox = screen.getByRole('checkbox', {
      name: /select spectator friend/i
    });

    expect(queuedCheckbox).toBeDisabled();
    expect(spectatorCheckbox).toBeDisabled();
    expect(screen.getByText(/already spectating this match/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send spectate invites/i })).toBeDisabled();

    await user.click(onlineCheckbox);
    await user.click(retryCheckbox);
    expect(screen.getByRole('button', { name: /send spectate invites/i })).toBeEnabled();
    await user.click(onlineCheckbox);
    expect(screen.getByRole('button', { name: /send spectate invites/i })).toBeEnabled();
    await user.click(retryCheckbox);
    expect(screen.getByRole('button', { name: /send spectate invites/i })).toBeDisabled();

    await user.click(onlineCheckbox);
    await user.click(retryCheckbox);
    await user.click(screen.getByRole('button', { name: /send spectate invites/i }));
    expect(onInvite).toHaveBeenCalledWith(['account-online', 'account-retry']);

    rerender(
      <SpectateInvitePanel
        friends={createFriends()}
        inviteStatuses={[
          {
            deliveryChannel: 'mixed',
            deliveryStatus: 'delivered',
            expiresAt: '2026-03-25T18:00:00.000Z',
            friendUserId: 'account-online',
            inviteId: 'invite-online',
            matchId: 'match-1',
            senderUserId: 'account-host',
            status: 'delivered'
          },
          {
            deliveryChannel: 'push',
            deliveryStatus: 'failed',
            expiresAt: '2026-03-25T18:00:00.000Z',
            friendUserId: 'account-retry',
            inviteId: 'invite-retry',
            matchId: 'match-1',
            senderUserId: 'account-host',
            status: 'failed'
          },
          {
            deliveryChannel: 'push',
            deliveryStatus: 'queued',
            expiresAt: '2026-03-25T18:00:00.000Z',
            friendUserId: 'account-pending',
            inviteId: 'invite-pending',
            matchId: 'match-1',
            senderUserId: 'account-host',
            status: 'queued'
          },
          {
            deliveryChannel: 'mixed',
            deliveryStatus: 'delivered',
            expiresAt: '2026-03-25T18:00:00.000Z',
            friendUserId: 'account-spectator',
            inviteId: 'invite-spectator',
            matchId: 'match-1',
            senderUserId: 'account-host',
            status: 'accepted'
          }
        ]}
        onInvite={onInvite}
      />
    );

    expect(onlineCheckbox).not.toBeChecked();
    expect(retryCheckbox).not.toBeChecked();
    expect(screen.getByText(/invite delivered/i)).toBeInTheDocument();
    expect(screen.getByText(/delivery failed\. retry available/i)).toBeInTheDocument();
    expect(screen.getByText(/queued until the friend logs back in/i)).toBeInTheDocument();
    expect(screen.getByText(/now spectating this match/i)).toBeInTheDocument();
  });

  it('shows alert messaging and disables submission while invites are in flight', () => {
    render(
      <SpectateInvitePanel
        errorMessage="Invite delivery is cooling down."
        friends={createFriends()}
        isSubmitting
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Invite delivery is cooling down.');
    expect(screen.getByRole('button', { name: /sending spectate invites/i })).toBeDisabled();
  });
});
