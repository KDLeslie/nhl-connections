/* Purpose: Verify leaderboard state transitions for loading, stale suppression, retries, and access handling. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCompetitiveLeaderboardStore } from './competitiveLeaderboardState';

describe('competitiveLeaderboardState', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns access-denied when no session context is provided', async () => {
    const store = createCompetitiveLeaderboardStore();

    const result = await store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      null,
      'page_open'
    );

    expect(result.panelState).toBe('access_denied');
    expect(result.message).toMatch(/log in or start a guest session/i);
  });

  it('maps loaded and empty responses while notifying subscribers', async () => {
    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        emptyStateVisible: false,
        entries: [
          {
            currentElo: 1500,
            isRequestingPlayer: true,
            lossCount: 1,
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
      })
      .mockResolvedValueOnce({
        availableFallbackViews: [
          {
            qualifier: null,
            scope: 'global'
          }
        ],
        emptyStateVisible: true,
        entries: [],
        generatedAt: '2026-03-17T00:00:01.000Z',
        kind: 'empty',
        panelState: 'empty',
        qualifier: '2099',
        rankingPolicy: 'policy',
        scope: 'seasonal',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_EMPTY',
        temporaryNoticeVisible: false
      });
    const listener = vi.fn();
    const store = createCompetitiveLeaderboardStore({ loadView });
    const unsubscribe = store.subscribe(listener);

    const loaded = await store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      {
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      'page_open'
    );
    const empty = await store.selectView(
      {
        qualifier: '2099',
        scope: 'seasonal'
      },
      {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    );

    expect(loaded.panelState).toBe('loaded');
    expect(loaded.entries).toHaveLength(1);
    expect(loaded.ownRankContext?.contextState).toBe('highlighted_in_view');

    expect(empty.panelState).toBe('empty');
    expect(empty.availableFallbackViews).toHaveLength(1);
    expect(listener).toHaveBeenCalled();

    unsubscribe();
    store.dispose();
  });

  it('schedules automatic retry for temporary failures and supports manual retry', async () => {
    vi.useFakeTimers();

    const loadView = vi
      .fn()
      .mockResolvedValueOnce({
        autoRetryScheduled: true,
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
        generatedAt: '2026-03-17T00:00:02.000Z',
        kind: 'loaded',
        panelState: 'loaded',
        qualifier: null,
        rankingPolicy: 'policy',
        scope: 'global',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
        temporaryNoticeVisible: false
      });
    const store = createCompetitiveLeaderboardStore({ loadView });
    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-2'
    };

    const temporary = await store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      sessionContext,
      'page_open'
    );

    expect(temporary.panelState).toBe('temporary_unavailable');
    expect(temporary.autoRetryScheduled).toBe(true);

    await vi.advanceTimersByTimeAsync(5000);
    expect(loadView).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        source: 'auto_retry'
      })
    );

    await store.retry(sessionContext);
    expect(loadView).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'manual_retry'
      })
    );

    store.dispose();
  });

  it('suppresses stale request completion and maps stale-suppressed and denial outcomes', async () => {
    let resolveFirst: (value: unknown) => void = () => undefined;
    const firstRequest = new Promise((resolve) => {
      resolveFirst = resolve;
    });
    const loadView = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        emptyStateVisible: false,
        entries: [
          {
            currentElo: 1400,
            isRequestingPlayer: false,
            lossCount: 2,
            playerId: 'account-2',
            playerName: 'player-2',
            rankPosition: 1,
            winCount: 5
          }
        ],
        generatedAt: '2026-03-17T00:00:03.000Z',
        kind: 'loaded',
        panelState: 'loaded',
        qualifier: 'na',
        rankingPolicy: 'policy',
        scope: 'regional',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
        temporaryNoticeVisible: false
      })
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED',
        kind: 'stale_suppressed',
        message: 'stale',
        retryable: true,
        scope: 'regional',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
      })
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
        kind: 'access_denied',
        message: 'denied'
      });

    const store = createCompetitiveLeaderboardStore({ loadView });
    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-3'
    };

    const firstLoad = store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      sessionContext,
      'page_open'
    );
    const secondLoad = store.loadLeaderboard(
      {
        qualifier: 'na',
        scope: 'regional'
      },
      sessionContext,
      'view_switch'
    );

    resolveFirst({
      emptyStateVisible: false,
      entries: [
        {
          currentElo: 1800,
          isRequestingPlayer: true,
          lossCount: 0,
          playerId: 'account-stale',
          playerName: 'stale-player',
          rankPosition: 1,
          winCount: 12
        }
      ],
      generatedAt: '2026-03-17T00:00:04.000Z',
      kind: 'loaded',
      panelState: 'loaded',
      qualifier: null,
      rankingPolicy: 'policy',
      scope: 'global',
      stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
      temporaryNoticeVisible: false
    });

    await Promise.all([firstLoad, secondLoad]);

    expect(store.getState().activeView.scope).toBe('regional');
    expect(store.getState().entries[0]?.playerId).toBe('account-2');

    const stale = await store.loadLeaderboard(
      {
        qualifier: 'na',
        scope: 'regional'
      },
      sessionContext,
      'view_switch'
    );
    expect(stale.message).toBe('stale');

    const denied = await store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      sessionContext,
      'manual_retry'
    );
    expect(denied.panelState).toBe('access_denied');

    store.dispose();
  });

  it('maps thrown request failures into access-denied fallback state', async () => {
    const store = createCompetitiveLeaderboardStore({
      loadView: vi.fn().mockRejectedValue(new Error('boom'))
    });

    const result = await store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      {
        playerType: 'registered_user',
        sessionId: 'session-4'
      },
      'page_open'
    );

    expect(result.panelState).toBe('access_denied');
    expect(result.message).toMatch(/could not be loaded/i);

    store.dispose();
  });

  it('ignores rejected stale requests when a newer request is already active', async () => {
    let rejectFirst: (reason?: unknown) => void = () => undefined;
    const firstRequest = new Promise((_, reject) => {
      rejectFirst = reject;
    });
    const loadView = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        emptyStateVisible: false,
        entries: [
          {
            currentElo: 1550,
            isRequestingPlayer: false,
            lossCount: 1,
            playerId: 'account-fresh',
            playerName: 'fresh-player',
            rankPosition: 1,
            winCount: 8
          }
        ],
        generatedAt: '2026-03-17T00:00:05.000Z',
        kind: 'loaded',
        panelState: 'loaded',
        qualifier: 'na',
        rankingPolicy: 'policy',
        scope: 'regional',
        stateMessageKey: 'COMPETITIVE_LEADERBOARD_LOADED',
        temporaryNoticeVisible: false
      });

    const store = createCompetitiveLeaderboardStore({ loadView });
    const sessionContext = {
      playerType: 'registered_user' as const,
      sessionId: 'session-stale-reject'
    };

    const firstLoad = store.loadLeaderboard(
      {
        qualifier: null,
        scope: 'global'
      },
      sessionContext,
      'page_open'
    );
    const secondLoad = store.loadLeaderboard(
      {
        qualifier: 'na',
        scope: 'regional'
      },
      sessionContext,
      'view_switch'
    );

    rejectFirst(new Error('stale request failed'));

    await Promise.all([firstLoad, secondLoad]);

    expect(store.getState().panelState).toBe('loaded');
    expect(store.getState().activeView.scope).toBe('regional');
    expect(store.getState().entries[0]?.playerId).toBe('account-fresh');

    store.dispose();
  });
});
