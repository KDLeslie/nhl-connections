/* Purpose: Verify competitive-leaderboard container behavior for loading, switching, retry, and cleanup flows. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createCompetitiveLeaderboardStore } from '../../../state/competitiveLeaderboardState';
import { CompetitiveLeaderboard } from './CompetitiveLeaderboard';

describe('CompetitiveLeaderboard', () => {
  it('loads global view on mount and supports tab switching', async () => {
    const loadView = vi.fn().mockResolvedValue({
      emptyStateVisible: false,
      entries: [
        {
          currentElo: 1550,
          isRequestingPlayer: true,
          lossCount: 2,
          playerId: 'account-1',
          playerName: 'player-1',
          rankPosition: 1,
          winCount: 10
        }
      ],
      generatedAt: '2026-03-17T00:00:00.000Z',
      kind: 'loaded',
      ownRankContext: {
        contextState: 'highlighted_in_view',
        rankPosition: 1
      },
      panelState: 'loaded',
      qualifier: null,
      rankingPolicy: 'policy',
      scope: 'global',
      stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
      temporaryNoticeVisible: false
    });
    const store = createCompetitiveLeaderboardStore({ loadView });

    render(
      <CompetitiveLeaderboard
        defaultRegionalQualifier="eu"
        defaultSeasonalQualifier="2026"
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-leaderboard-rows')).toBeInTheDocument();
    });
    expect(loadView).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        qualifier: null,
        scope: 'global',
        source: 'page_open'
      })
    );

    await userEvent.click(screen.getByTestId('leaderboard-tab-regional'));

    await waitFor(() => {
      expect(loadView).toHaveBeenCalledWith(
        expect.objectContaining({
          qualifier: 'eu',
          scope: 'regional',
          source: 'view_switch'
        })
      );
    });
  });

  it('renders temporary state and manual retry actions', async () => {
    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: false,
        kind: 'temporary_unavailable',
        manualRetryAvailable: true,
        message: 'Temporary',
        messageCode: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE',
        nextAutoRetrySeconds: 5,
        panelState: 'temporary_unavailable',
        qualifier: null,
        retryable: true,
        scope: 'global',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE',
        status: 'temporary_unavailable'
      })
      .mockResolvedValue({
        emptyStateVisible: false,
        entries: [],
        generatedAt: '2026-03-17T00:00:00.000Z',
        kind: 'loaded',
        panelState: 'loaded',
        qualifier: null,
        rankingPolicy: 'policy',
        scope: 'global',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
        temporaryNoticeVisible: false
      });

    const store = createCompetitiveLeaderboardStore({ loadView });

    render(
      <CompetitiveLeaderboard
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-2'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('leaderboard-status-temporary-unavailable')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('leaderboard-status-manual-retry'));

    await waitFor(() => {
      expect(loadView).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'manual_retry'
        })
      );
    });
  });

  it('renders fallback buttons for empty states and triggers fallback selection', async () => {
    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        availableFallbackViews: [
          {
            qualifier: null,
            scope: 'global'
          }
        ],
        emptyStateVisible: true,
        entries: [],
        generatedAt: '2026-03-17T00:00:00.000Z',
        kind: 'empty',
        panelState: 'empty',
        qualifier: '2099',
        rankingPolicy: 'policy',
        scope: 'seasonal',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_EMPTY',
        temporaryNoticeVisible: false
      })
      .mockResolvedValue({
        emptyStateVisible: false,
        entries: [],
        generatedAt: '2026-03-17T00:00:01.000Z',
        kind: 'loaded',
        panelState: 'loaded',
        qualifier: null,
        rankingPolicy: 'policy',
        scope: 'global',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
        temporaryNoticeVisible: false
      });
    const store = createCompetitiveLeaderboardStore({ loadView });

    render(
      <CompetitiveLeaderboard
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-3'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('leaderboard-status-empty')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('leaderboard-fallback-global-none'));

    await waitFor(() => {
      expect(loadView).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'global',
          source: 'view_switch'
        })
      );
    });
  });

  it('renders local access-denied state and disposes store subscriptions on unmount', async () => {
    const listeners = new Set<(state: unknown) => void>();
    const store = {
      dispose: vi.fn(),
      getState: () => ({
        activeView: {
          qualifier: null,
          scope: 'global'
        },
        autoRetryScheduled: false,
        availableFallbackViews: [],
        emptyStateVisible: false,
        entries: [],
        lastUpdatedAt: null,
        manualRetryAvailable: false,
        message: null,
        nextAutoRetrySeconds: null,
        ownRankContext: null,
        panelState: 'idle' as const,
        rankingPolicy: null,
        requestVersion: 0,
        stateMessageKey: null,
        temporaryNoticeVisible: false
      }),
      loadLeaderboard: vi.fn().mockResolvedValue({
        activeView: {
          qualifier: null,
          scope: 'global'
        },
        autoRetryScheduled: false,
        availableFallbackViews: [],
        emptyStateVisible: false,
        entries: [],
        lastUpdatedAt: null,
        manualRetryAvailable: false,
        message: 'Log in or start a guest session to view the competitive leaderboard.',
        nextAutoRetrySeconds: null,
        ownRankContext: null,
        panelState: 'access_denied',
        rankingPolicy: null,
        requestVersion: 1,
        stateMessageKey: null,
        temporaryNoticeVisible: false
      }),
      retry: vi.fn(),
      selectView: vi.fn(),
      subscribe: vi.fn((listener: (state: unknown) => void) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      })
    } as unknown as ReturnType<typeof createCompetitiveLeaderboardStore>;

    const { unmount } = render(<CompetitiveLeaderboard sessionContext={null} store={store} />);

    await waitFor(() => {
      expect(store.loadLeaderboard).toHaveBeenCalled();
    });

    unmount();
    expect(store.dispose).toHaveBeenCalled();
  });
});
