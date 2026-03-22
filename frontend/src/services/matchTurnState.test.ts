/* Purpose: Verify match turn-state and player-search API helpers map successful responses and throw otherwise. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMatchTurnState, searchMatchPlayers } from './matchTurnState';

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

const guestSession = {
  guestSessionId: 'guest-session-1',
  participantId: 'guest-participant-1',
  playerType: 'guest_user' as const
};

describe('matchTurnState', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads the current turn state with match headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () =>
        JSON.stringify({
          currentParticipantId: 'participant-2',
          currentParticipantLabel: 'Away Opponent',
          currentPlayer: {
            canonicalPlayerId: '8477934',
            displayName: 'Leon Draisaitl'
          },
          isCurrentUsersTurn: false,
          participants: [],
          recentPlayers: [],
          startingPlayer: {
            canonicalPlayerId: '8478402',
            displayName: 'Connor McDavid'
          },
          turnId: 'turn-2'
        })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await getMatchTurnState('match-1', registeredSession);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-1/turn-state',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(result.currentPlayer?.displayName).toBe('Leon Draisaitl');
    expect(result.currentParticipantLabel).toBe('Away Opponent');
  });

  it('loads fuzzy player suggestions', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () =>
        JSON.stringify({
          candidates: [
            {
              canonicalPlayerId: '8475786',
              displayName: 'Zach Hyman'
            }
          ]
        })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await searchMatchPlayers('match-1', 'zac hymn', registeredSession);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-1/player-search?q=zac+hymn',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(result[0]?.displayName).toBe('Zach Hyman');
  });

  it('returns an empty list when player-search returns a non-array candidates payload', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () =>
        JSON.stringify({
          candidates: {
            canonicalPlayerId: '8475786',
            displayName: 'Zach Hyman'
          }
        })
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await searchMatchPlayers('match-1', 'zac hymn', registeredSession);

    expect(result).toEqual([]);
  });

  it('loads the current turn state with guest session headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () =>
        JSON.stringify({
          currentParticipantId: 'guest-participant-1',
          currentParticipantLabel: 'Guest Player',
          currentPlayer: null,
          isCurrentUsersTurn: true,
          participants: [],
          recentPlayers: [],
          startingPlayer: null,
          turnId: 'turn-guest-1'
        })
    });
    vi.stubGlobal('fetch', fetchMock);

    await getMatchTurnState('match-guest-1', guestSession);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-guest-1/turn-state',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'guest-participant-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('throws when turn-state or search endpoints return unexpected statuses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 503,
        text: async () => JSON.stringify({})
      })
      .mockResolvedValueOnce({
        status: 500,
        text: async () => JSON.stringify({})
      });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getMatchTurnState('match-1', registeredSession)).rejects.toThrow(
      /unable to refresh match turn state/i
    );
    await expect(searchMatchPlayers('match-1', 'zac hymn', registeredSession)).rejects.toThrow(
      /unable to search match players/i
    );
  });
});
