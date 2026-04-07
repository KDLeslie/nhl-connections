/* Purpose: Verify UC-15 feedback service request headers and response mapping for history, reconnect, and recovery APIs. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getMatchPowerupFeedbackHistory,
  getMatchPowerupReconnectSummary,
  recoverMatchPowerupFeedback
} from './matchPowerupFeedbackService';

const registeredSessionContext = {
  participantId: 'account:registered-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-registered-1'
};

const guestSessionContext = {
  guestSessionId: 'guest-session-1',
  participantId: 'guest:guest-session-1',
  playerType: 'guest_user' as const
};

describe('matchPowerupFeedbackService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps history and reconnect success responses with registered and guest headers', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            entries: [],
            matchId: 'match-uc15'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            matchId: 'match-uc15',
            participantId: 'guest:guest-session-1',
            resyncStatus: 'complete',
            stateSnapshot: {},
            summaries: []
          }),
          { status: 200 }
        )
      );

    await expect(
      getMatchPowerupFeedbackHistory({
        matchId: 'match-uc15',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'history_loaded',
      status: 200
    });

    await expect(
      getMatchPowerupReconnectSummary({
        matchId: 'match-uc15',
        sessionContext: guestSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'reconnect_loaded',
      status: 200
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-uc15/feedback/history',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'account:registered-1',
          'x-session-id': 'session-registered-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-uc15/feedback/reconnect-summary',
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

  it('maps fallback recovery success response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          authoritativeStateVersion: 4,
          fallbackNoticeText:
            'A powerup outcome was received with incomplete details. The latest state was restored.',
          feedbackOutcomeId: 'feedback-1',
          outcomeType: 'fallback_recovered',
          refreshStatus: 'reconciled',
          stalePresentationCleared: true,
          stateSnapshot: {},
          summaryMessage: 'Momentum Boost applied successfully.'
        }),
        { status: 200 }
      )
    );

    await expect(
      recoverMatchPowerupFeedback({
        failureReason: 'malformed_payload',
        feedbackOutcomeId: 'feedback-1',
        matchId: 'match-uc15',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'recovery_loaded',
      status: 200
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/matches/match-uc15/feedback/feedback-1/recover',
      expect.objectContaining({
        body: JSON.stringify({
          failureReason: 'malformed_payload'
        }),
        headers: {
          'content-type': 'application/json',
          'x-match-participant-id': 'account:registered-1',
          'x-session-id': 'session-registered-1'
        },
        method: 'POST'
      })
    );
  });

  it('maps service errors and fallback messages for non-200 responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
            message: 'Forbidden for this participant.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MATCH_POWERUP_FEEDBACK_INVALID_REQUEST'
          }),
          { status: 400 }
        )
      );

    await expect(
      getMatchPowerupFeedbackHistory({
        matchId: 'match-uc15',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_FORBIDDEN',
      kind: 'error',
      message: 'Forbidden for this participant.',
      status: 403
    });

    await expect(
      getMatchPowerupReconnectSummary({
        matchId: 'match-uc15',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      kind: 'error',
      message: 'Unable to load reconnect feedback summary right now.',
      status: 500
    });

    await expect(
      recoverMatchPowerupFeedback({
        failureReason: 'incomplete_payload',
        feedbackOutcomeId: 'feedback-2',
        matchId: 'match-uc15',
        sessionContext: registeredSessionContext
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_POWERUP_FEEDBACK_INVALID_REQUEST',
      kind: 'error',
      message: 'Unable to recover powerup feedback details right now.',
      status: 400
    });
  });
});
