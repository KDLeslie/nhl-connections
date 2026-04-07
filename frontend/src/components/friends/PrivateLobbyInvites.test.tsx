/* Purpose: Verify the private-lobby invite inbox renders empty, retryable, and accept states correctly. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PrivateLobbyInvites } from './PrivateLobbyInvites';

describe('PrivateLobbyInvites', () => {
  it('renders loading and empty states', () => {
    const { rerender } = render(
      <PrivateLobbyInvites
        errorMessage="Invite inbox temporarily unavailable."
        invites={[]}
        isLoading
      />
    );

    expect(screen.getByTestId('private-lobby-invites-loading')).toBeInTheDocument();
    expect(screen.getByText(/checking for private lobby invites/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/invite inbox temporarily unavailable/i);

    rerender(
      <PrivateLobbyInvites errorMessage="Invite inbox temporarily unavailable." invites={[]} />
    );

    expect(screen.getByTestId('private-lobby-invites-empty')).toBeInTheDocument();
    expect(screen.getByText(/no private lobby invites are waiting right now/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/invite inbox temporarily unavailable/i);
  });

  it('renders accept and retry labels based on reservation state', async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();

    render(
      <PrivateLobbyInvites
        errorMessage="Invite sync delayed."
        invites={[
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: 'Join us',
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE456',
            inviteId: 'invite-2',
            inviteLink: 'https://example.test/lobbies/join/INVITE456',
            inviterDisplayName: 'friend_beta',
            lobbyId: 'LOBBY456',
            message: null,
            reservationExpiresAt: '2099-03-15T18:02:00.000Z',
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'accepted'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE789',
            inviteId: 'invite-3',
            inviteLink: 'https://example.test/lobbies/join/INVITE789',
            inviterDisplayName: 'friend_gamma',
            lobbyId: 'LOBBY789',
            message: null,
            reservationExpiresAt: '2020-03-15T18:02:00.000Z',
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'accepted'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE999',
            inviteId: 'invite-4',
            inviteLink: 'https://example.test/lobbies/join/INVITE999',
            inviterDisplayName: 'friend_delta',
            lobbyId: 'LOBBY999',
            message: null,
            opensAsSpectator: true,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'pending'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE555',
            inviteId: 'invite-5',
            inviteLink: 'https://example.test/lobbies/join/INVITE555',
            inviterDisplayName: 'friend_epsilon',
            lobbyId: 'LOBBY555',
            message: null,
            opensAsSpectator: true,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'accepted'
          },
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE321',
            inviteId: 'invite-6',
            inviteLink: 'https://example.test/lobbies/join/INVITE321',
            inviterDisplayName: 'friend_zeta',
            lobbyId: 'LOBBY321',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'pending'
          }
        ]}
        onAccept={onAccept}
      />
    );

    expect(screen.getAllByRole('button', { name: /accept & join/i })).toHaveLength(3);
    expect(screen.getByRole('button', { name: /retry join/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /watch live/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resume spectating/i })).toBeInTheDocument();
    expect(screen.getByText(/message: join us/i)).toBeInTheDocument();
    expect(screen.getByText(/reservation held until/i)).toBeInTheDocument();
    expect(screen.getByText(/reservation expired\. accept again to retry joining\./i)).toBeInTheDocument();
    expect(screen.getByText(/queued while you were away and ready to open now\./i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /this match is already live\. opening this invite will watch as a spectator instead of taking a player slot\./i
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/already connected in read-only spectator mode\./i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/invite sync delayed/i);

    await user.click(screen.getAllByRole('button', { name: /accept & join/i })[0]);

    expect(onAccept).toHaveBeenCalledWith(
      expect.objectContaining({
        inviteId: 'invite-1',
        inviteCode: 'INVITE123'
      })
    );
  });

  it('shows an in-progress label while one invite is being opened', () => {
    render(
      <PrivateLobbyInvites
        acceptingInviteId="invite-loading"
        invites={[
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE-LOADING',
            inviteId: 'invite-loading',
            inviteLink: 'https://example.test/lobbies/join/INVITE-LOADING',
            inviterDisplayName: 'friend_loading',
            lobbyId: 'LOBBY-LOADING',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered'
          }
        ]}
      />
    );

    expect(screen.getByRole('button', { name: /opening/i })).toBeDisabled();
  });
});
