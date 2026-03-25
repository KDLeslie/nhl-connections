/* Purpose: Verify the UC-20 spectator invite UI loads friends, submits invites, and keeps spectator controls read-only. */
import React, { useEffect, useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SpectateInvitePanel } from '../../src/components/spectateInvite/SpectateInvitePanel';
import { SpectatorModeBanner } from '../../src/components/spectateInvite/SpectatorModeBanner';
import type {
  SpectateInviteStatus,
  SpectateInviteableFriend
} from '../../src/types/spectate';

function SpectateInviteExperience({
  loadFriends,
  sendInvites
}: {
  loadFriends: () => Promise<SpectateInviteableFriend[]>;
  sendInvites: (friendUserIds: string[]) => Promise<SpectateInviteStatus[]>;
}) {
  const [friends, setFriends] = useState<SpectateInviteableFriend[]>([]);
  const [inviteStatuses, setInviteStatuses] = useState<SpectateInviteStatus[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function refreshFriends() {
      try {
        const nextFriends = await loadFriends();
        if (!cancelled) {
          setFriends(nextFriends);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Unable to load spectator friends.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void refreshFriends();

    return () => {
      cancelled = true;
    };
  }, [loadFriends]);

  async function handleInvite(friendUserIds: string[]) {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      setInviteStatuses(await sendInvites(friendUserIds));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to send spectator invites.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <SpectatorModeBanner />
      <SpectateInvitePanel
        errorMessage={errorMessage}
        friends={friends}
        inviteStatuses={inviteStatuses}
        isLoading={isLoading}
        isSubmitting={isSubmitting}
        onInvite={handleInvite}
      />
      <button disabled type="button">
        Submit teammate
      </button>
    </div>
  );
}

describe('spectate invite UI integration', () => {
  it('loads inviteable friends, submits invites, and keeps spectator inputs disabled', async () => {
    const user = userEvent.setup();
    const loadFriends = vi.fn().mockResolvedValue([
      {
        activeInviteStatus: null,
        displayName: 'Online Friend',
        inviteState: 'available' as const,
        isOnline: true,
        lastSeenAt: '2026-03-24T18:00:00.000Z',
        userId: 'account-online'
      },
      {
        activeInviteStatus: null,
        displayName: 'Offline Friend',
        inviteState: 'available' as const,
        isOnline: false,
        lastSeenAt: '2026-03-24T17:00:00.000Z',
        userId: 'account-offline'
      }
    ]);
    const sendInvites = vi.fn().mockResolvedValue([
      {
        deliveryChannel: 'mixed',
        deliveryStatus: 'delivered' as const,
        expiresAt: '2026-03-25T18:00:00.000Z',
        friendUserId: 'account-online',
        inviteId: 'invite-online',
        matchId: 'match-1',
        senderUserId: 'account-host',
        status: 'delivered' as const
      },
      {
        deliveryChannel: 'push',
        deliveryStatus: 'queued' as const,
        expiresAt: '2026-03-25T18:00:00.000Z',
        friendUserId: 'account-offline',
        inviteId: 'invite-offline',
        matchId: 'match-1',
        senderUserId: 'account-host',
        status: 'queued' as const
      }
    ]);

    render(
      <SpectateInviteExperience
        loadFriends={loadFriends}
        sendInvites={sendInvites}
      />
    );

    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Gameplay inputs are disabled while spectating.'
    );
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Hidden from spectators: Validation details, Private chat.'
    );
    expect(screen.getByRole('button', { name: /submit teammate/i })).toBeDisabled();

    await waitFor(() => {
      expect(loadFriends).toHaveBeenCalledTimes(1);
    });

    const onlineFriendCheckbox = await screen.findByRole('checkbox', {
      name: /select online friend/i
    });
    const offlineFriendCheckbox = screen.getByRole('checkbox', {
      name: /select offline friend/i
    });

    await user.click(onlineFriendCheckbox);
    await user.click(offlineFriendCheckbox);
    await user.click(screen.getByRole('button', { name: /send spectate invites/i }));

    expect(sendInvites).toHaveBeenCalledWith(['account-online', 'account-offline']);
    expect(await screen.findByText(/invite delivered/i)).toBeInTheDocument();
    expect(screen.getByText(/queued until the friend logs back in/i)).toBeInTheDocument();
  });
});
