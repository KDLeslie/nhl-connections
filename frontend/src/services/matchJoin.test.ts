/* Purpose: Verify matchJoin API client behavior for local auth checks and accepted/rejected server responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { joinMatch } from './matchJoin';

describe('matchJoin', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a local rejected response when no session context exists', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    await expect(
      joinMatch({
        matchType: 'random',
        sessionContext: null
      })
    ).resolves.toEqual({
      message: 'Start a guest session or log in before joining a match.',
      reason: 'connection_failed',
      status: 'rejected'
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps accepted responses for registered players', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          matchId: 'PUBLIC-1',
          matchStatus: 'forming',
          playerSlotId: 'participant-1',
          realtimeEndpoint: '/realtime/matches',
          sessionType: 'registered',
          status: 'accepted'
        }),
        {
          status: 200
        }
      )
    );

    await expect(
      joinMatch({
        clientSessionId: 'client-1',
        matchType: 'random',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-1'
        }
      })
    ).resolves.toEqual({
      matchId: 'PUBLIC-1',
      matchStatus: 'forming',
      playerSlotId: 'participant-1',
      realtimeEndpoint: '/realtime/matches',
      sessionType: 'registered',
      status: 'accepted'
    });
  });

  it('preserves optional turn sync fields when the backend provides them', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          currentPlayerId: '8478402',
          matchId: 'PRIVATE-1',
          matchStatus: 'active',
          playerSlotId: 'participant-2',
          realtimeEndpoint: '/realtime/matches',
          sessionType: 'guest',
          status: 'accepted',
          turnId: 'turn-4'
        }),
        {
          status: 200
        }
      )
    );

    await expect(
      joinMatch({
        clientSessionId: 'client-4',
        lobbyCode: 'INVITE123',
        matchType: 'private',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      currentPlayerId: '8478402',
      matchId: 'PRIVATE-1',
      matchStatus: 'active',
      playerSlotId: 'participant-2',
      realtimeEndpoint: '/realtime/matches',
      sessionType: 'guest',
      status: 'accepted',
      turnId: 'turn-4'
    });
  });

  it('maps rejected responses for guest players', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Invalid or expired lobby code.',
          reason: 'invalid_code',
          status: 'rejected'
        }),
        {
          status: 400
        }
      )
    );

    await expect(
      joinMatch({
        clientSessionId: 'client-2',
        lobbyCode: 'BADCODE',
        matchType: 'private',
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      message: 'Invalid or expired lobby code.',
      reason: 'invalid_code',
      status: 'rejected'
    });
  });

  it('throws when the server returns an unexpected status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Server exploded.'
        }),
        {
          status: 500
        }
      )
    );

    await expect(
      joinMatch({
        clientSessionId: 'client-3',
        matchType: 'random',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        }
      })
    ).rejects.toThrow('Unexpected join-match response received from the server.');
  });
});
