/* Purpose: Verify timeoutApi maps success responses, emits correct headers/query strings, and throws on non-200 statuses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getMatchTimeoutResync,
  getMatchTimeoutResult,
  resolveMatchTimeout
} from './timeoutApi';

describe('timeoutApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts timeout resolution for registered users with participant and session headers', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          idempotencyKey: 'match-10::turn-1::2026-03-24T00:00:01.000Z',
          matchId: 'match-10',
          outcome: 'eliminated',
          participantId: 'participant-1',
          reason: 'timeout',
          resolvedAt: '2026-03-24T00:00:01.000Z',
          wasDuplicate: false,
          winnerParticipantId: null
        }),
        {
          status: 200
        }
      )
    );

    const response = await resolveMatchTimeout(
      'match-10',
      {
        participantId: 'participant-1',
        playerType: 'registered_user',
        sessionId: 'session-1'
      },
      {
        turnId: 'turn-1'
      }
    );

    expect(response.wasDuplicate).toBe(false);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/matches/match-10/timeout');
    expect(fetchSpy.mock.calls[0][1]).toMatchObject({
      headers: {
        'content-type': 'application/json',
        'x-match-participant-id': 'participant-1',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });
  });

  it('requests timeout result and resync snapshots with guest headers and turn query scope', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            matchId: 'match-10',
            outcome: 'eliminated',
            participantId: 'participant-1',
            reason: 'timeout',
            resolvedAt: '2026-03-24T00:00:01.000Z',
            winnerParticipantId: null
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            activeParticipantId: 'participant-2',
            expiresAt: '2026-03-24T00:00:10.000Z',
            matchId: 'match-10',
            remainingMs: 1000,
            serverTimestamp: '2026-03-24T00:00:09.000Z',
            timeoutResult: null,
            turnId: 'turn-1',
            version: 2
          }),
          {
            status: 200
          }
        )
      );

    const timeoutResult = await getMatchTimeoutResult(
      'match-10',
      {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        playerType: 'guest_user'
      },
      {
        turnId: 'turn-1'
      }
    );
    const resync = await getMatchTimeoutResync(
      'match-10',
      {
        guestSessionId: 'guest-1',
        participantId: 'participant-1',
        playerType: 'guest_user'
      },
      {
        turnId: 'turn-1'
      }
    );

    expect(timeoutResult.reason).toBe('timeout');
    expect(resync.version).toBe(2);
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/matches/match-10/timeout?turnId=turn-1');
    expect(fetchSpy.mock.calls[1][0]).toBe('/api/matches/match-10/timeout/resync?turnId=turn-1');
    expect(fetchSpy.mock.calls[1][1]).toMatchObject({
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-match-participant-id': 'participant-1',
        'x-player-role': 'guest_user'
      },
      method: 'GET'
    });
  });

  it('throws when timeout endpoints return unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          errorCode: 'timeout_result_not_found'
        }),
        {
          status: 404
        }
      )
    );

    await expect(
      getMatchTimeoutResult(
        'missing-match',
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        },
        {
          turnId: 'turn-1'
        }
      )
    ).rejects.toThrow('Unable to load timeout result.');
  });

  it('throws when timeout resolution and resync endpoints return non-200 statuses', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'timeout_not_expired'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'match_not_found'
          }),
          {
            status: 404
          }
        )
      );

    await expect(
      resolveMatchTimeout(
        'match-10',
        {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      )
    ).rejects.toThrow('Unable to resolve timeout.');

    await expect(
      getMatchTimeoutResync(
        'missing-match',
        {
          guestSessionId: 'guest-1',
          participantId: 'participant-1',
          playerType: 'guest_user'
        }
      )
    ).rejects.toThrow('Unable to resync timeout state.');

    expect(fetchSpy.mock.calls[1][0]).toBe('/api/matches/missing-match/timeout/resync');
  });
});
