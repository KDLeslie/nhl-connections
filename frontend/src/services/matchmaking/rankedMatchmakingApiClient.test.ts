/* Purpose: Verify ranked matchmaking API client mappings for entry, status, and leave outcomes. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  enterRankedMatchmakingQueue,
  getRankedMatchmakingRequestStatus,
  leaveRankedMatchmakingQueue
} from './rankedMatchmakingApiClient';

describe('rankedMatchmakingApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps entry responses for accepted and duplicate queue requests', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeBandState: 'initial',
            messageCode: 'RANKED_QUEUE_SEARCHING',
            ratingStatus: 'established',
            requestId: 'request-accepted',
            status: 'searching_initial_band',
            timeoutAt: '2026-03-20T00:00:00.000Z',
            waitProgressSeconds: 0
          }),
          { status: 202 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeBandState: 'expanded',
            messageCode: 'RANKED_QUEUE_EXPANDED',
            preferredOpponentClass: 'connection_priority_within_band',
            ratingStatus: 'established',
            requestId: 'request-duplicate',
            status: 'searching_expanded_band',
            timeoutAt: '2026-03-20T00:00:30.000Z',
            waitProgressSeconds: 12
          }),
          { status: 200 }
        )
      );

    await expect(
      enterRankedMatchmakingQueue(
        {
          playerType: 'registered_user',
          sessionId: 'session-ranked'
        },
        'client-request-1'
      )
    ).resolves.toMatchObject({
      duplicated: false,
      kind: 'accepted',
      snapshot: {
        requestId: 'request-accepted',
        status: 'searching_initial_band'
      }
    });

    await expect(
      enterRankedMatchmakingQueue({
        playerType: 'registered_user',
        sessionId: 'session-ranked'
      })
    ).resolves.toMatchObject({
      duplicated: true,
      kind: 'accepted',
      snapshot: {
        messageCode: 'RANKED_QUEUE_EXPANDED',
        preferredOpponentClass: 'connection_priority_within_band',
        status: 'searching_expanded_band'
      }
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matchmaking/ranked/requests',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-session-id': 'session-ranked'
        },
        method: 'POST'
      })
    );
  });

  it('maps entry forbidden, access-denied, and unexpected responses including guest headers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
            message: 'Guests cannot enter ranked queue.',
            queueRequestCreated: false
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
            message: 'Session expired.'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      enterRankedMatchmakingQueue({
        guestSessionId: 'guest-ranked',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
      kind: 'forbidden',
      queueRequestCreated: false
    });

    await expect(
      enterRankedMatchmakingQueue({
        playerType: 'registered_user',
        sessionId: 'session-expired'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Session expired.'
    });

    await expect(
      enterRankedMatchmakingQueue({
        playerType: 'registered_user',
        sessionId: 'session-unexpected'
      })
    ).rejects.toThrow(/Unexpected ranked-matchmaking entry response/i);

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matchmaking/ranked/requests',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-guest-session-id': 'guest-ranked',
          'x-player-role': 'guest_user'
        },
        method: 'POST'
      })
    );
  });

  it('maps status responses and falls back when payload values are invalid', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeBandState: 'expanded',
            matchId: 'match-123',
            messageCode: 'RANKED_QUEUE_MATCHED',
            preferredOpponentClass: 'connection_priority_within_band',
            ratingStatus: 'established',
            requestId: 'request-status',
            status: 'matched',
            timeoutAt: '2026-03-20T00:00:50.000Z',
            waitProgressSeconds: 15
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeBandState: 'unexpected-band',
            matchId: 99,
            messageCode: 'UNKNOWN',
            preferredOpponentClass: 'unknown-class',
            ratingStatus: 'other',
            requestId: 100,
            status: 'unknown_status',
            timeoutAt: null,
            waitProgressSeconds: 'nan'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'Missing queue request.'
          }),
          { status: 404 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
            message: 'No access.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }));

    await expect(
      getRankedMatchmakingRequestStatus('request-status', {
        playerType: 'registered_user',
        sessionId: 'session-status'
      })
    ).resolves.toMatchObject({
      kind: 'status',
      snapshot: {
        matchId: 'match-123',
        messageCode: 'RANKED_QUEUE_MATCHED',
        preferredOpponentClass: 'connection_priority_within_band',
        status: 'matched'
      }
    });

    await expect(
      getRankedMatchmakingRequestStatus('request-status-fallback', {
        playerType: 'registered_user',
        sessionId: 'session-status'
      })
    ).resolves.toMatchObject({
      kind: 'status',
      snapshot: {
        activeBandState: 'initial',
        matchId: null,
        messageCode: 'RANKED_QUEUE_SEARCHING',
        preferredOpponentClass: 'none',
        ratingStatus: 'unrated',
        requestId: 'unknown-request',
        status: 'queued',
        timeoutAt: '1970-01-01T00:00:00.000Z',
        waitProgressSeconds: 0
      }
    });

    await expect(
      getRankedMatchmakingRequestStatus('request-missing', {
        playerType: 'registered_user',
        sessionId: 'session-status'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
      kind: 'not_found'
    });

    await expect(
      getRankedMatchmakingRequestStatus('request-denied', {
        playerType: 'registered_user',
        sessionId: 'session-status'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
      kind: 'access_denied'
    });

    await expect(
      getRankedMatchmakingRequestStatus('request-failure', {
        playerType: 'registered_user',
        sessionId: 'session-status'
      })
    ).rejects.toThrow(/Unexpected ranked-matchmaking status response/i);
  });

  it('maps leave responses for success, not-found, access-denied, and unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'Request does not exist.'
          }),
          { status: 404 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
            message: 'Access denied.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      leaveRankedMatchmakingQueue('request-left', {
        playerType: 'registered_user',
        sessionId: 'session-leave'
      })
    ).resolves.toEqual({
      kind: 'left'
    });

    await expect(
      leaveRankedMatchmakingQueue('request-missing', {
        playerType: 'registered_user',
        sessionId: 'session-leave'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
      kind: 'not_found'
    });

    await expect(
      leaveRankedMatchmakingQueue('request-denied', {
        playerType: 'registered_user',
        sessionId: 'session-leave'
      })
    ).resolves.toMatchObject({
      errorCode: 'RANKED_MATCHMAKING_ACCESS_DENIED',
      kind: 'access_denied'
    });

    await expect(
      leaveRankedMatchmakingQueue('request-error', {
        playerType: 'registered_user',
        sessionId: 'session-leave'
      })
    ).rejects.toThrow(/Unexpected ranked-matchmaking leave response/i);
  });
});
