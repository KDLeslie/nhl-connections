/* Purpose: Verify the profile page covers placeholder, summary, recovery, and history loading branches. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ProfileSummaryResult } from '../../services/profileApiClient';
import { ProfilePage } from './ProfilePage';

describe('ProfilePage', () => {
  it('renders the placeholder state without a session context', () => {
    render(<ProfilePage />);

    expect(screen.getByTestId('profile-placeholder')).toBeInTheDocument();
  });

  it('renders unavailable and access-denied states', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'PROFILE_UNAVAILABLE',
        kind: 'unavailable',
        message: 'Profile data is temporarily unavailable.',
        retryHint: 'refresh_or_revisit_profile',
        retryable: true
      })
      .mockResolvedValueOnce({
        errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
        kind: 'access_denied',
        message: 'Please log in again.',
        recoveryAction: 'relogin'
      });

    render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('profile-unavailable')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /refresh snapshot/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-access-denied')).toBeInTheDocument();
    });
  });

  it('renders the guest access-denied recovery action copy', async () => {
    const loadSummary = vi.fn().mockResolvedValue({
      errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID',
      kind: 'access_denied',
      message: 'Start over.',
      recoveryAction: 'start_new_guest_session'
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
      expect(screen.getByTestId('profile-access-denied')).toBeInTheDocument();
    });
    expect(screen.getByTestId('profile-access-denied')).toHaveTextContent('Start a new guest session.');
  });

  it('renders partial registered data and the history forbidden branch', async () => {
    const user = userEvent.setup();
    const loadHistory = vi.fn().mockResolvedValue({
      errorCode: 'PROFILE_HISTORY_REGISTERED_ONLY',
      kind: 'history_forbidden',
      message: 'Registered only.'
    });
    const loadSummary = vi.fn().mockResolvedValue({
      availableData: {
        eloRating: 1325,
        losses: 2,
        wins: 4
      },
      kind: 'partial',
      message: 'Some profile details are currently unavailable.',
      missingFields: ['recentGames'],
      playerType: 'registered_user',
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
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
      expect(screen.getByTestId('profile-partial')).toBeInTheDocument();
    });
    expect(screen.getByText('1325')).toBeInTheDocument();
    expect(screen.getByTestId('recent-games-unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view full history/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-history-forbidden')).toBeInTheDocument();
    });
  });

  it('renders unavailable stat values and an empty successful history state', async () => {
    const user = userEvent.setup();
    const loadHistory = vi.fn().mockResolvedValue({
      accountId: 'account-1',
      games: [],
      kind: 'history',
      retrievedAt: '2026-03-14T12:00:00.000Z'
    });
    const loadSummary = vi.fn().mockResolvedValue({
      availableData: {
        eloRating: 1325
      },
      kind: 'partial',
      message: 'Some profile details are currently unavailable.',
      missingFields: ['wins', 'losses'],
      playerType: 'registered_user',
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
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
      expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    });
    expect(screen.getByText('Unavailable')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /view full history/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-history')).toBeInTheDocument();
    });
    expect(screen.getByText('No historical games recorded yet.')).toBeInTheDocument();
  });

  it('renders an unavailable ELO value when a partial snapshot omits eloRating', async () => {
    const loadSummary = vi.fn().mockResolvedValue({
      availableData: {
        losses: 2,
        wins: 4
      },
      kind: 'partial',
      message: 'Some profile details are currently unavailable.',
      missingFields: ['eloRating'],
      playerType: 'registered_user',
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z'
    });

    render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-missing-elo'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    });

    const eloCard = screen.getByText('Current ELO').closest('article');
    expect(eloCard).not.toBeNull();
    expect(eloCard).toHaveTextContent('Unavailable');
    expect(screen.getByText('4-2')).toBeInTheDocument();
  });

  it('renders guest snapshots and hides the full-history action', async () => {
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
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /view full history/i })).not.toBeInTheDocument();
  });

  it('handles summary and history request failures thrown by the loaders', async () => {
    const user = userEvent.setup();
    const loadHistory = vi.fn().mockRejectedValue(new Error('boom'));
    const loadSummary = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1400,
        kind: 'summary',
        losses: 3,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
        wins: 5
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
      expect(screen.getByTestId('profile-unavailable')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /refresh snapshot/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view full history/i }));
    await waitFor(() => {
      expect(screen.getByTestId('profile-history-error')).toBeInTheDocument();
    });
  });

  it('ignores a late successful summary response after the session context is cleared', async () => {
    let resolveSummary: ((value: ProfileSummaryResult) => void) | undefined;
    const loadSummary = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSummary = resolve;
        })
    );
    const { rerender } = render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-late-success'
        }}
      />
    );

    await waitFor(() => {
      expect(loadSummary).toHaveBeenCalledTimes(1);
    });

    rerender(<ProfilePage loadSummary={loadSummary} sessionContext={null} />);
    resolveSummary?.({
      autoRefreshEnabled: false,
      eloRating: 1500,
      kind: 'summary',
      losses: 2,
      playerType: 'registered_user',
      recentGames: [],
      snapshotCapturedAt: '2026-03-14T12:00:00.000Z',
      wins: 7
    });

    await Promise.resolve();
    await Promise.resolve();

    expect(screen.getByTestId('profile-placeholder')).toBeInTheDocument();
    expect(screen.queryByTestId('profile-summary')).not.toBeInTheDocument();
  });

  it('ignores a late failed summary response after unmount', async () => {
    let rejectSummary: ((reason?: unknown) => void) | undefined;
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const loadSummary = vi.fn().mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectSummary = reject;
        })
    );
    const { unmount } = render(
      <ProfilePage
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-late-failure'
        }}
      />
    );

    await waitFor(() => {
      expect(loadSummary).toHaveBeenCalledTimes(1);
    });

    unmount();
    rejectSummary?.(new Error('late failure'));

    await Promise.resolve();
    await Promise.resolve();

    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
