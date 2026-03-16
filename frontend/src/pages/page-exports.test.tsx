/* Purpose: Exercise page-level re-export modules so coverage includes the public page entrypoints. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LobbyPage } from './LobbyPage';
import { MatchmakingPage } from './MatchmakingPage';
import { ProfilePage } from './ProfilePage';
import { PrivateLobbyPage } from './PrivateLobbyPage';
import { GuestEntryPage } from './guest/GuestEntryPage';

describe('page exports', () => {
  it('renders the profile page from the page-level export', async () => {
    const loadSummary = vi.fn().mockResolvedValue({
      autoRefreshEnabled: false,
      eloRating: 1000,
      kind: 'summary',
      losses: 0,
      playerType: 'guest_user',
      recentGames: [],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
      wins: 0
    });

    render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          guestSessionId: 'guest-export',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    });
  });

  it('renders the guest entry page from the page-level export', () => {
    render(<GuestEntryPage />);

    expect(screen.getByRole('button', { name: /play as guest/i })).toBeInTheDocument();
  });

  it('renders the private lobby page from the page-level export', () => {
    render(
      <PrivateLobbyPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-export'
        }}
      />
    );

    expect(screen.getByRole('button', { name: /create private lobby/i })).toBeInTheDocument();
  });

  it('renders the lobby page alias from the page-level export', () => {
    render(
      <LobbyPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-export'
        }}
      />
    );

    expect(screen.getByRole('button', { name: /create private lobby/i })).toBeInTheDocument();
  });

  it('renders the matchmaking page from the page-level export', () => {
    render(
      <MatchmakingPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-export'
        }}
      />
    );

    expect(screen.getByRole('button', { name: /join public lobby/i })).toBeInTheDocument();
  });
});
