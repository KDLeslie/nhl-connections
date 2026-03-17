/* Purpose: Verify competitive-rating API client mapping for ensure and retrieval branches. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ensureCompetitiveRating,
  getCurrentCompetitiveRating
} from './competitiveRatingApiClient';

describe('competitiveRatingApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps ensure responses for available, guest restriction, temporary unavailable, and access denied', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            contextAccessAllowed: true,
            eloRating: 1000,
            initializedAt: '2026-03-16T00:00:00.000Z',
            messageCode: 'NONE',
            requestedContext: 'competitive_profile',
            status: 'baseline_created'
          }),
          { status: 201 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            contextAccessAllowed: true,
            eloRating: 1000,
            initializedAt: '2026-03-16T00:00:00.000Z',
            messageCode: 'NONE',
            requestedContext: 'ranked_queue',
            status: 'existing_rating'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            contextAccessAllowed: false,
            message: 'Create an account to unlock persistent ranked tracking.',
            messageCode: 'ACCOUNT_REQUIRED',
            requestedContext: 'ranked_queue',
            status: 'guest_restricted'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            contextAccessAllowed: false,
            message: 'Unavailable.',
            messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
            rankedEntryBlocked: true,
            reason: 'storage_unavailable',
            requestedContext: 'ranked_queue',
            retryable: true,
            status: 'temporary_unavailable'
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_RATING_SESSION_INVALID',
            message: 'Invalid session.'
          }),
          { status: 401 }
        )
      );

    await expect(
      ensureCompetitiveRating('competitive_profile', {
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'available',
      status: 'baseline_created'
    });

    await expect(
      ensureCompetitiveRating('ranked_queue', {
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'available',
      status: 'existing_rating'
    });

    await expect(
      ensureCompetitiveRating('ranked_queue', {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'guest_restricted',
      status: 'guest_restricted'
    });

    await expect(
      ensureCompetitiveRating('ranked_queue', {
        playerType: 'registered_user',
        sessionId: 'session-2'
      })
    ).resolves.toMatchObject({
      kind: 'temporary_unavailable',
      reason: 'storage_unavailable'
    });

    await expect(
      ensureCompetitiveRating('competitive_profile', {
        playerType: 'registered_user',
        sessionId: 'session-3'
      })
    ).resolves.toMatchObject({
      errorCode: 'COMPETITIVE_RATING_SESSION_INVALID',
      kind: 'access_denied'
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/competitive-rating/ensure',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-session-id': 'session-1'
        },
        method: 'POST'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/competitive-rating/ensure',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-guest-session-id': 'guest-1',
          'x-player-role': 'guest_user'
        },
        method: 'POST'
      })
    );
  });

  it('maps retrieval responses for available, missing, temporary unavailable, and access denied', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            eloRating: 1000,
            initializedAt: '2026-03-16T00:00:00.000Z',
            lastRetrievedAt: '2026-03-16T00:00:01.000Z',
            visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_RATING_NOT_INITIALIZED',
            message: 'Not initialized.',
            nextAction: 'call_ensure'
          }),
          { status: 409 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
            message: 'Unavailable.',
            reason: 'existing_record_invalid',
            retryable: true
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'COMPETITIVE_RATING_ACCOUNT_REQUIRED',
            message: 'Create an account.'
          }),
          { status: 403 }
        )
      );

    await expect(
      getCurrentCompetitiveRating({
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'available',
      eloRating: 1000
    });

    await expect(
      getCurrentCompetitiveRating({
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'not_initialized',
      nextAction: 'call_ensure'
    });

    await expect(
      getCurrentCompetitiveRating({
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'temporary_unavailable',
      reason: 'existing_record_invalid'
    });

    await expect(
      getCurrentCompetitiveRating({
        guestSessionId: 'guest-2',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      errorCode: 'COMPETITIVE_RATING_ACCOUNT_REQUIRED'
    });
  });

  it('throws for unexpected ensure and retrieval responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      ensureCompetitiveRating('competitive_profile', {
        playerType: 'registered_user',
        sessionId: 'session-x'
      })
    ).rejects.toThrow(/Unexpected competitive-rating ensure response/i);

    await expect(
      getCurrentCompetitiveRating({
        playerType: 'registered_user',
        sessionId: 'session-x'
      })
    ).rejects.toThrow(/Unexpected competitive-rating retrieval response/i);
  });

  it('uses default access-denied code and message when server omits denial details', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 400 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }));

    await expect(
      ensureCompetitiveRating('competitive_profile', {
        playerType: 'registered_user',
        sessionId: 'session-default-denied-ensure'
      })
    ).resolves.toMatchObject({
      errorCode: 'COMPETITIVE_RATING_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Competitive rating access is currently unavailable.'
    });

    await expect(
      getCurrentCompetitiveRating({
        playerType: 'registered_user',
        sessionId: 'session-default-denied-read'
      })
    ).resolves.toMatchObject({
      errorCode: 'COMPETITIVE_RATING_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Competitive rating access is currently unavailable.'
    });
  });
});
