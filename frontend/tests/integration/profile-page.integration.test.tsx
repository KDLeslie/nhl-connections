/* Purpose: Verify the UC-04 profile page integrates registered, guest, refresh, and fallback acceptance flows. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProfilePage } from '../../src/components/ProfilePage/ProfilePage';

describe('profilePage integration', () => {
  it('AT-04-01, AT-04-07, and AT-04-08 render the registered snapshot and full history without trends or filters', async () => {
    const user = userEvent.setup();
    const loadHistory = vi.fn().mockResolvedValue({
      accountId: 'account-1',
      games: [
        {
          gameId: 'game-history-1',
          opponentLabel: 'History Opponent',
          outcome: 'win',
          playedAt: '2026-03-14T12:00:00.000Z'
        }
      ],
      kind: 'history',
      retrievedAt: '2026-03-14T12:30:00.000Z'
    });
    const loadSummary = vi.fn().mockResolvedValue({
      autoRefreshEnabled: false,
      eloRating: 1460,
      kind: 'summary',
      losses: 4,
      playerType: 'registered_user',
      recentGames: [
        {
          gameId: 'game-1',
          opponentLabel: 'Recent Opponent',
          outcome: 'win',
          playedAt: '2026-03-14T12:00:00.000Z'
        }
      ],
      snapshotCapturedAt: '2026-03-14T12:05:00.000Z',
      wins: 9
    });

    render(
      <ProfilePage
        loadHistory={loadHistory}
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1460')).toBeInTheDocument();
    });
    expect(screen.getByText('9-4')).toBeInTheDocument();
    expect(screen.getByText('Recent Opponent')).toBeInTheDocument();
    expect(screen.queryByText(/trend/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /sort/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view full history/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-history')).toBeInTheDocument();
    });
    expect(screen.getByText('History Opponent')).toBeInTheDocument();
  });

  it('AT-04-02 renders the limited guest snapshot', async () => {
    const loadSummary = vi.fn().mockResolvedValue({
      autoRefreshEnabled: false,
      eloRating: 1000,
      kind: 'summary',
      losses: 0,
      playerType: 'guest_user',
      recentGames: [],
      snapshotCapturedAt: '2026-03-14T12:05:00.000Z',
      wins: 0
    });

    render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1000')).toBeInTheDocument();
    });
    expect(screen.getByText('0-0')).toBeInTheDocument();
    expect(screen.getByTestId('recent-games-empty')).toBeInTheDocument();
  });

  it('AT-04-03 and AT-04-04 keep the view static while open and update only on refresh or revisit', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1200,
        kind: 'summary',
        losses: 1,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-14T12:05:00.000Z',
        wins: 3
      })
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1250,
        kind: 'summary',
        losses: 1,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-14T12:15:00.000Z',
        wins: 4
      })
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1300,
        kind: 'summary',
        losses: 2,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-14T12:25:00.000Z',
        wins: 5
      });

    const { rerender } = render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1200')).toBeInTheDocument();
    });
    expect(loadSummary).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('1250')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /refresh snapshot/i }));
    await waitFor(() => {
      expect(screen.getByText('1250')).toBeInTheDocument();
    });

    rerender(<ProfilePage loadSummary={loadSummary} sessionContext={null} />);
    rerender(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1300')).toBeInTheDocument();
    });
  });

  it('AT-04-05 and AT-04-06 render unavailable, partial, and expired-session recovery states', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1400,
        kind: 'summary',
        losses: 2,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-14T12:05:00.000Z',
        wins: 6
      })
      .mockResolvedValueOnce({
        errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
        kind: 'access_denied',
        message: 'Please log in again.',
        recoveryAction: 'relogin'
      });
    const { rerender } = render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('1400')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /refresh snapshot/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-access-denied')).toBeInTheDocument();
    });

    rerender(
      <ProfilePage
        loadSummary={vi.fn().mockResolvedValue({
          errorCode: 'PROFILE_UNAVAILABLE',
          kind: 'unavailable',
          message: 'Profile data is temporarily unavailable.',
          retryHint: 'refresh_or_revisit_profile',
          retryable: true
        })}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-2'
        }}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('profile-unavailable')).toBeInTheDocument();
    });

    rerender(
      <ProfilePage
        loadSummary={vi.fn().mockResolvedValue({
          availableData: {
            eloRating: 1400,
            losses: 2,
            wins: 6
          },
          kind: 'partial',
          message: 'Some profile details are currently unavailable.',
          missingFields: ['recentGames'],
          playerType: 'registered_user',
          snapshotCapturedAt: '2026-03-14T12:10:00.000Z'
        })}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-3'
        }}
      />
    );
    await waitFor(() => {
      expect(screen.getByTestId('profile-partial')).toBeInTheDocument();
    });
    expect(screen.getByText(/Missing fields: recentGames/i)).toBeInTheDocument();
  });
});
