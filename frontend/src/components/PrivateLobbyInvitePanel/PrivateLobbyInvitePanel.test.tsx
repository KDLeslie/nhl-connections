/* Purpose: Verify the invite panel displays current invite credentials and triggers regeneration. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyInvitePanel } from './PrivateLobbyInvitePanel';

describe('PrivateLobbyInvitePanel', () => {
  it('shows invite details and lets the host regenerate the invite', async () => {
    const user = userEvent.setup();
    const onRegenerate = vi.fn();

    render(
      <PrivateLobbyInvitePanel
        helperMessage="In-app friend invites will switch to spectator mode once the match is live."
        inviteCode="INVITE123"
        inviteExpiresAt="2026-03-16T18:00:00.000Z"
        inviteLink="https://example.test/lobbies/join/INVITE123"
        onRegenerate={onRegenerate}
      />
    );

    expect(screen.getByText('INVITE123')).toBeInTheDocument();
    expect(
      screen.getByRole('link', {
        name: /example\.test\/lobbies\/join\/INVITE123/i
      })
    ).toHaveAttribute('href', 'https://example.test/lobbies/join/INVITE123');
    expect(screen.getByText(/switch to spectator mode once the match is live/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /regenerate invite/i }));
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('renders disabled and error states', () => {
    render(
      <PrivateLobbyInvitePanel
        errorMessage="Regeneration is temporarily unavailable."
        inviteCode="INVITE123"
        inviteExpiresAt="2026-03-16T18:00:00.000Z"
        inviteLink="https://example.test/lobbies/join/INVITE123"
        isRegenerating
        onRegenerate={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Regeneration is temporarily unavailable.');
    expect(screen.getByRole('button', { name: /regenerating invite/i })).toBeDisabled();
  });

  it('omits the regenerate control when no host action is provided', () => {
    render(
      <PrivateLobbyInvitePanel
        inviteCode="INVITE123"
        inviteExpiresAt="2026-03-16T18:00:00.000Z"
        inviteLink="https://example.test/lobbies/join/INVITE123"
      />
    );

    expect(screen.queryByRole('button', { name: /regenerate invite/i })).not.toBeInTheDocument();
  });
});
