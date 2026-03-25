/* Purpose: Verify chain API response mapping, headers, and error-path handling for chain snapshots. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getChainSnapshot } from './chainApi';

describe('chainApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps success, unauthorized, forbidden, and not-found responses', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entries: [
              {
                displayName: 'Connor McDavid',
                entryId: 'chain-entry-0',
                explanationDetail: null,
                orderIndex: 0,
                playerId: '8478402',
                submittedAt: '2026-03-20T18:00:00.000Z',
                submittedByParticipantId: null,
                validationDetail: null,
                validationDetailId: null
              }
            ],
            lastUpdatedAt: '2026-03-20T18:00:00.000Z',
            matchId: 'match-1',
            version: 1
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'Session required.'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'Forbidden participant.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'No chain exists.'
          }),
          { status: 404 }
        )
      );

    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      reason: 'mismatch',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'success'
    });
    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'unauthorized',
      message: 'Session required.'
    });
    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'forbidden',
      message: 'Forbidden participant.'
    });
    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'not_found',
      message: 'No chain exists.'
    });

    const firstCall = fetchSpy.mock.calls[0];
    expect(firstCall?.[0]).toBe('/api/matches/match-1/chain?reason=mismatch&requestContext=snapshot');
    expect((firstCall?.[1] as RequestInit).headers).toMatchObject({
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    });
  });

  it('uses guest headers, defaults reason/context values, and throws for unknown status', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entries: [],
            lastUpdatedAt: '2026-03-20T18:00:00.000Z',
            matchId: 'match-guest',
            version: 0
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'teapot' }), {
          status: 418
        })
      );

    await expect(getChainSnapshot({
      matchId: 'match guest',
      participantId: 'participant-guest',
      sessionContext: {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      }
    })).resolves.toMatchObject({
      kind: 'success'
    });

    await expect(getChainSnapshot({
      matchId: 'match-guest',
      participantId: 'participant-guest',
      reason: '  ',
      requestContext: 'resync',
      sessionContext: {
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      }
    })).rejects.toThrow(/Unexpected chain snapshot response/u);

    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/matches/match%20guest/chain?reason=mismatch&requestContext=snapshot');
    expect((fetchSpy.mock.calls[0]?.[1] as RequestInit).headers).toMatchObject({
      'x-guest-session-id': 'guest-1',
      'x-match-participant-id': 'participant-guest',
      'x-player-role': 'guest_user'
    });
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/matches/match-guest/chain?reason=mismatch&requestContext=resync');
  });

  it('uses default fallback messages when contract error payloads omit message text', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 401
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: '   ' }), {
          status: 403
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({}), {
          status: 404
        })
      );

    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'unauthorized',
      message: 'A valid match session is required.'
    });
    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'forbidden',
      message: 'Only an active participant can view this chain.'
    });
    await expect(getChainSnapshot({
      matchId: 'match-1',
      participantId: 'participant-1',
      requestContext: 'snapshot',
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    })).resolves.toMatchObject({
      kind: 'not_found',
      message: 'No chain snapshot exists for this match.'
    });
  });
});
