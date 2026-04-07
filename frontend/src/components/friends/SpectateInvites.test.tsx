/* Purpose: Verify the spectate invite inbox renders empty, loading, and actionable live invites. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SpectateInvites } from './SpectateInvites';

describe('SpectateInvites', () => {
  it('renders loading and empty states', () => {
    const { rerender } = render(
      <SpectateInvites
        errorMessage="Inbox refresh failed."
        invites={[]}
        isLoading
      />
    );
    expect(screen.getByText(/checking for spectate invites/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Inbox refresh failed.');

    rerender(<SpectateInvites errorMessage="Still unavailable." invites={[]} />);
    expect(screen.getByText(/no live-match spectate invites are waiting right now/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Still unavailable.');
  });

  it('renders invites, shows accept progress, and forwards watch actions', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();

    const invite = {
      deliveryChannel: 'mixed' as const,
      deliveryStatus: 'delivered' as const,
      expiresAt: '2026-04-07T20:00:00.000Z',
      inviteId: 'spectate-1',
      matchId: 'match-1',
      senderDisplayName: 'SkaterOne',
      senderUserId: 'friend-1',
      sentAt: '2026-04-06T20:00:00.000Z',
      status: 'delivered' as const
    };

    const { rerender } = render(
      <SpectateInvites
        acceptingInviteId="spectate-1"
        errorMessage="One invite could not be refreshed."
        invites={[invite]}
        onAccept={onAccept}
      />
    );

    expect(screen.getByText(/skaterone/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /opening/i })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('One invite could not be refreshed.');

    rerender(
      <SpectateInvites
        errorMessage="One invite could not be refreshed."
        invites={[invite]}
        onAccept={onAccept}
      />
    );

    await user.click(screen.getByRole('button', { name: /watch live/i }));
    expect(onAccept).toHaveBeenCalledWith(
      expect.objectContaining({
        inviteId: 'spectate-1',
        matchId: 'match-1'
      })
    );
  });

  it('omits the populated-state alert when there is no invite error', () => {
    render(
      <SpectateInvites
        invites={[
          {
            deliveryChannel: 'mixed',
            deliveryStatus: 'delivered',
            expiresAt: '2026-04-07T20:00:00.000Z',
            inviteId: 'spectate-2',
            matchId: 'match-2',
            senderDisplayName: 'SkaterTwo',
            senderUserId: 'friend-2',
            sentAt: '2026-04-06T20:00:00.000Z',
            status: 'delivered'
          }
        ]}
      />
    );

    expect(screen.getByTestId('spectate-invites')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
