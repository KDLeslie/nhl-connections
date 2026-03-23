/* Purpose: Verify turnStateApi fetches snapshot payloads and maps error paths for UC-08 clients. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTurnStateSnapshot, toTurnIndicatorState } from './turnStateApi';

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

const guestSession = {
  guestSessionId: 'guest-session-1',
  participantId: 'participant-guest-1',
  playerType: 'guest_user' as const
};

const snapshot = {
  activePlayerAvatar: null,
  activePlayerId: '8477934',
  activePlayerName: 'Leon Draisaitl',
  currentParticipantId: 'participant-2',
  currentParticipantLabel: 'Away Opponent',
  errorMessage: null,
  expiresAt: '2026-03-20T18:00:30.000Z',
  isCurrentUsersTurn: false,
  isPaused: false,
  isSpectator: false,
  matchId: 'match-1',
  participants: [],
  remainingMs: 19_200,
  resyncState: 'idle' as const,
  serverTimestamp: '2026-03-20T18:00:10.800Z',
  statusMessage: null,
  turnId: 'turn-4'
};

describe('turnStateApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches a turn snapshot for registered players and maps it to indicator state', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () => JSON.stringify(snapshot)
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await getTurnStateSnapshot('match-1', registeredSession);
    const indicatorState = toTurnIndicatorState(result);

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
    expect(result.activePlayerName).toBe('Leon Draisaitl');
    expect(indicatorState.turnId).toBe('turn-4');
    expect(indicatorState.resyncState).toBe('idle');
  });

  it('fetches turn snapshots for guest sessions with guest auth headers', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      text: async () => JSON.stringify(snapshot)
    });
    vi.stubGlobal('fetch', fetchMock);

    await getTurnStateSnapshot('match-guest-1', guestSession);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-guest-1/turn-state',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'participant-guest-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('throws a snapshot-unavailable error for 503 responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 503,
        text: async () =>
          JSON.stringify({
            message: 'Turn state snapshot is temporarily unavailable.',
            status: 'unavailable'
          })
      })
    );

    await expect(getTurnStateSnapshot('match-1', registeredSession)).rejects.toThrow(
      /temporarily unavailable/i
    );
  });

  it('falls back to a default unavailable message when 503 responses omit message text', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 503,
        text: async () => JSON.stringify({})
      })
    );

    await expect(getTurnStateSnapshot('match-1', registeredSession)).rejects.toThrow(
      /snapshot is unavailable/i
    );
  });

  it('throws a generic refresh error for unexpected statuses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 500,
        text: async () => JSON.stringify({})
      })
    );

    await expect(getTurnStateSnapshot('match-1', registeredSession)).rejects.toThrow(
      /unable to refresh match turn state/i
    );
  });
});
