/* Purpose: Verify current-match lookup and reconnect API mapping plus auth header selection. */
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createMatchHeaders,
  getCurrentMatch,
  reconnectToCurrentMatch
} from './currentMatchApi';

const getJsonMock = vi.hoisted(() => vi.fn());
const postJsonMock = vi.hoisted(() => vi.fn());

vi.mock('./apiClient', () => ({
  getJson: (...args: unknown[]) => getJsonMock(...args),
  postJson: (...args: unknown[]) => postJsonMock(...args)
}));

describe('currentMatchApi', () => {
  afterEach(() => {
    getJsonMock.mockReset();
    postJsonMock.mockReset();
  });

  it('returns null when no session context is provided', async () => {
    await expect(getCurrentMatch(null)).resolves.toBeNull();
    expect(getJsonMock).not.toHaveBeenCalled();
  });

  it('maps 204 and 200 current-match responses and uses guest auth headers', async () => {
    getJsonMock
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        data: {
          currentPlayerId: 'player-2',
          matchId: 'match-2',
          matchMode: 'ranked',
          matchStatus: 'active',
          participantId: 'participant-2',
          turnId: 'turn-9'
        },
        status: 200
      });

    const guestContext = {
      guestSessionId: 'guest-22',
      playerType: 'guest_user' as const
    };

    await expect(getCurrentMatch(guestContext)).resolves.toBeNull();
    await expect(getCurrentMatch(guestContext)).resolves.toEqual({
      currentPlayerId: 'player-2',
      matchId: 'match-2',
      matchMode: 'ranked',
      matchStatus: 'active',
      participantId: 'participant-2',
      turnId: 'turn-9'
    });

    expect(getJsonMock).toHaveBeenNthCalledWith(1, '/api/matches/current', {
      'x-guest-session-id': 'guest-22',
      'x-player-role': 'guest_user'
    });
  });

  it('throws when current-match endpoint returns a non-success status', async () => {
    getJsonMock.mockResolvedValue({ status: 500 });

    await expect(
      getCurrentMatch({
        playerType: 'registered_user',
        sessionId: 'session-77'
      })
    ).rejects.toThrow('Unable to load the current match.');
  });

  it('creates participant headers for registered sessions', () => {
    expect(
      createMatchHeaders(
        {
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        'participant-3'
      )
    ).toEqual({
      'x-match-participant-id': 'participant-3',
      'x-session-id': 'session-3'
    });
  });

  it('reconnects on 200 and maps kind to restored', async () => {
    postJsonMock.mockResolvedValue({
      data: {
        actionEligibility: 'blocked_until_resync',
        matchId: 'match-7',
        participantId: 'participant-7',
        reconnectStatus: 'restored',
        resyncRequired: true
      },
      status: 200
    });

    await expect(
      reconnectToCurrentMatch({
        matchId: 'match-7',
        participantId: 'participant-7',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-7'
        }
      })
    ).resolves.toEqual({
      actionEligibility: 'blocked_until_resync',
      kind: 'restored',
      matchId: 'match-7',
      participantId: 'participant-7',
      reconnectStatus: 'restored',
      resyncRequired: true
    });

    expect(postJsonMock).toHaveBeenCalledWith(
      '/api/matches/match-7/reconnect',
      { participantId: 'participant-7' },
      {
        'x-match-participant-id': 'participant-7',
        'x-session-id': 'session-7'
      }
    );
  });

  it('maps rejected reconnect responses for 403 and 409 to kind=rejected', async () => {
    postJsonMock
      .mockResolvedValueOnce({
        data: {
          matchId: 'match-8',
          message: 'Reconnect rejected: identity mismatch.',
          participantId: 'participant-8',
          reconnectStatus: 'rejected_identity_mismatch'
        },
        status: 403
      })
      .mockResolvedValueOnce({
        data: {
          actionEligibility: 'not_allowed',
          matchId: 'match-9',
          message: 'Reconnect rejected: timer expired.',
          participantId: 'participant-9',
          reconnectStatus: 'rejected_timer_expired'
        },
        status: 409
      });

    await expect(
      reconnectToCurrentMatch({
        matchId: 'match-8',
        participantId: 'participant-8',
        sessionContext: {
          guestSessionId: 'guest-8',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      kind: 'rejected',
      matchId: 'match-8',
      message: 'Reconnect rejected: identity mismatch.',
      participantId: 'participant-8',
      reconnectStatus: 'rejected_identity_mismatch'
    });

    await expect(
      reconnectToCurrentMatch({
        matchId: 'match-9',
        participantId: 'participant-9',
        sessionContext: {
          guestSessionId: 'guest-9',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      actionEligibility: 'not_allowed',
      kind: 'rejected',
      matchId: 'match-9',
      message: 'Reconnect rejected: timer expired.',
      participantId: 'participant-9',
      reconnectStatus: 'rejected_timer_expired'
    });

    expect(postJsonMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-8/reconnect',
      { participantId: 'participant-8' },
      {
        'x-guest-session-id': 'guest-8',
        'x-match-participant-id': 'participant-8',
        'x-player-role': 'guest_user'
      }
    );
  });

  it('throws when reconnect endpoint returns an unexpected status', async () => {
    postJsonMock.mockResolvedValue({ status: 500 });

    await expect(
      reconnectToCurrentMatch({
        matchId: 'match-10',
        participantId: 'participant-10',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-10'
        }
      })
    ).rejects.toThrow('Unable to reconnect to the current match.');
  });
});
