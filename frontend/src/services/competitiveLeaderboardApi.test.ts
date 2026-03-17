/* Purpose: Verify competitive-leaderboard API client mapping for loaded, empty, retryable failure, stale, and denial branches. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCompetitiveLeaderboardView } from './competitiveLeaderboardApi';

describe('competitiveLeaderboardApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps loaded and empty responses while preserving query and header shape', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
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
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            availableFallbackViews: [
              {
                qualifier: null,
                scope: 'global'
              }
            ],
            emptyStateVisible: true,
            entries: [],
            generatedAt: '2026-03-17T00:00:00.000Z',
            panelState: 'empty',
            qualifier: '2099',
            rankingPolicy: 'policy',
            scope: 'seasonal',
            stateMessageKey: 'COMPETITIVE_LEADERBOARD_EMPTY',
            temporaryNoticeVisible: false
          }),
          { status: 200 }
        )
      );

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        },
        source: 'page_open'
      })
    ).resolves.toMatchObject({
      kind: 'loaded',
      panelState: 'loaded'
    });

    await expect(
      getCompetitiveLeaderboardView({
        qualifier: '2099',
        scope: 'seasonal',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        },
        source: 'view_switch'
      })
    ).resolves.toMatchObject({
      kind: 'empty',
      panelState: 'empty'
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/leaderboards/competitive?scope=global&source=page_open',
      expect.objectContaining({
        headers: {
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/leaderboards/competitive?scope=seasonal&source=view_switch&qualifier=2099',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('maps temporary-unavailable, stale-suppressed, and access-denied responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRetryScheduled: true,
            manualRetryAvailable: true,
            message: 'Temporary failure',
            messageCode: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE',
            nextAutoRetrySeconds: 5,
            panelState: 'temporary_unavailable',
            qualifier: null,
            retryable: true,
            scope: 'global',
            stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE',
            status: 'temporary_unavailable'
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED',
            message: 'Stale',
            retryable: true,
            scope: 'global',
            stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
          }),
          { status: 409 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
            message: 'Denied'
          }),
          { status: 401 }
        )
      );

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        source: 'page_open'
      })
    ).resolves.toMatchObject({
      kind: 'temporary_unavailable',
      retryable: true
    });

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        source: 'view_switch'
      })
    ).resolves.toMatchObject({
      kind: 'stale_suppressed',
      retryable: true
    });

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        source: 'manual_retry'
      })
    ).resolves.toMatchObject({
      errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
      kind: 'access_denied',
      message: 'Denied'
    });
  });

  it('uses default denial messaging and throws for unexpected responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        source: 'page_open'
      })
    ).resolves.toMatchObject({
      errorCode: 'COMPETITIVE_LEADERBOARD_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Competitive leaderboard access is currently unavailable.'
    });

    await expect(
      getCompetitiveLeaderboardView({
        scope: 'global',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        source: 'view_switch'
      })
    ).rejects.toThrow(/Unexpected competitive-leaderboard response/i);
  });
});
