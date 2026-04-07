/* Purpose: Verify the spectate invite inbox renders empty, loading, and actionable live invites. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SpectateInvites } from './SpectateInvites';

describe('SpectateInvites', () => {
  it('renders loading and empty states', () => {
    const { rerender } = render(<SpectateInvites invites={[]} isLoading />);
    expect(screen.getByText(/checking for spectate invites/i)).toBeInTheDocument();

    rerender(<SpectateInvites invites={[]} />);
    expect(screen.getByText(/no live-match spectate invites are waiting right now/i)).toBeInTheDocument();
  });

  it('renders invites and forwards watch actions', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();

    render(
      <SpectateInvites
        invites={[
          {
            deliveryChannel: 'mixed',
            deliveryStatus: 'delivered',
            expiresAt: '2026-04-07T20:00:00.000Z',
            inviteId: 'spectate-1',
            matchId: 'match-1',
            senderDisplayName: 'SkaterOne',
            senderUserId: 'friend-1',
            sentAt: '2026-04-06T20:00:00.000Z',
            status: 'delivered'
          }
        ]}
        onAccept={onAccept}
      />
    );

    expect(screen.getByText(/skaterone/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /watch live/i }));
    expect(onAccept).toHaveBeenCalledWith(
      expect.objectContaining({
        inviteId: 'spectate-1',
        matchId: 'match-1'
      })
    );
  });
});
