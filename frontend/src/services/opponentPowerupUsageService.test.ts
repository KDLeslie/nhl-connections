/* Purpose: Verify UC-16 opponent usage service header mapping, response handling, and realtime-event parsing. */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getOpponentPowerupReconnectSummary,
  getOpponentPowerupUsageReviewRecords,
  parseOpponentPowerupUsageRealtimeEvent
} from './opponentPowerupUsageService';

const registeredSessionContext = {
  participantId: 'account:viewer',
  playerType: 'registered_user' as const,
  sessionId: 'session-viewer'
};

const guestSessionContext = {
  guestSessionId: 'guest-session-1',
  participantId: 'guest:guest-session-1',
  playerType: 'guest_user' as const
};

describe('opponentPowerupUsageService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps review and reconnect success responses with registered and guest headers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entries: [],
            matchId: 'match-uc16'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            matchId: 'match-uc16',
            participantId: 'guest:guest-session-1',
            resyncStatus: 'complete',
            stateSnapshot: {},
            summaries: []
          }),
          { status: 200 }
        )
      );

    await expect(
      getOpponentPowerupUsageReviewRecords({
        matchId: 'match-uc16',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'review_records_loaded',
      status: 200
    });

    await expect(
      getOpponentPowerupReconnectSummary({
        matchId: 'match-uc16',
        sessionContext: guestSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'reconnect_loaded',
      status: 200
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-uc16/opponent-usage/review-records',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'account:viewer',
          'x-session-id': 'session-viewer'
        },
        method: 'GET'
      })
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-uc16/opponent-usage/reconnect-summary',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'guest:guest-session-1',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('maps service errors and fallback messages for non-200 responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
            message: 'Forbidden for this participant.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }));

    await expect(
      getOpponentPowerupUsageReviewRecords({
        matchId: 'match-uc16',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_FORBIDDEN',
      kind: 'error',
      message: 'Forbidden for this participant.',
      status: 403
    });

    await expect(
      getOpponentPowerupReconnectSummary({
        matchId: 'match-uc16',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'error',
      message: 'Unable to load opponent usage reconnect summary right now.',
      status: 500
    });
  });

  it('parses only valid opponent usage realtime payloads', () => {
    expect(parseOpponentPowerupUsageRealtimeEvent(null)).toBeNull();
    expect(parseOpponentPowerupUsageRealtimeEvent({})).toBeNull();
    expect(
      parseOpponentPowerupUsageRealtimeEvent({
        eventType: 'other_event',
        payload: {}
      })
    ).toBeNull();
    expect(
      parseOpponentPowerupUsageRealtimeEvent({
        eventType: 'opponent_powerup_usage',
        payload: null
      })
    ).toBeNull();

    expect(
      parseOpponentPowerupUsageRealtimeEvent({
        eventType: 'opponent_powerup_usage',
        payload: {
          sequenceNumber: 1,
          usageOutcomeId: 'usage-1'
        }
      })
    ).toMatchObject({
      eventType: 'opponent_powerup_usage'
    });
  });
});
