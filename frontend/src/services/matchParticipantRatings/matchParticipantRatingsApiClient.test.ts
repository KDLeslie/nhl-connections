/* Purpose: Verify match participant-rating API client mapping for loaded, partial, retryable, and denied responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMatchParticipantRatingsView } from './matchParticipantRatingsApiClient';

describe('matchParticipantRatingsApiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps loaded and partial-success responses while preserving route and header shape', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRetryScheduled: false,
            generatedAt: '2026-03-24T01:00:00.000Z',
            manualRetryAvailable: false,
            matchId: 'match-1',
            panelState: 'loaded',
            participants: [
              {
                displayName: 'opponent',
                exactEloRating: 1632,
                participantId: 'participant-2',
                policyReason: 'ranked_exact_display',
                ratingState: 'exact_rating',
                stateLabelKey: 'EXACT_RATING'
              }
            ],
            phase: 'in_match',
            temporaryNoticeVisible: false,
            visibilityPolicy: 'ranked_exact_display'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRetryScheduled: true,
            generatedAt: '2026-03-24T01:00:01.000Z',
            manualRetryAvailable: true,
            matchId: 'match-1',
            nextAutoRetrySeconds: 5,
            panelState: 'partial_success',
            participants: [
              {
                displayName: 'opponent',
                exactEloRating: null,
                participantId: 'participant-2',
                policyReason: 'retrieval_temporarily_unavailable',
                ratingState: 'temporarily_unavailable',
                stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE'
              }
            ],
            phase: 'pre_match',
            temporaryNoticeVisible: true,
            visibilityPolicy: 'ranked_exact_display'
          }),
          { status: 206 }
        )
      );

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-1',
        phase: 'in_match',
        sessionContext: {
          participantId: 'participant-1',
          playerType: 'registered_user',
          sessionId: 'session-1'
        },
        source: 'panel_open'
      })
    ).resolves.toMatchObject({
      kind: 'loaded',
      panelState: 'loaded'
    });

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-1',
        phase: 'pre_match',
        sessionContext: {
          guestSessionId: 'guest-1',
          participantId: 'participant-guest',
          playerType: 'guest_user'
        },
        source: 'roster_open'
      })
    ).resolves.toMatchObject({
      kind: 'partial_success',
      panelState: 'partial_success'
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-1/participants/ratings?phase=in_match&source=panel_open',
      expect.objectContaining({
        headers: {
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-1/participants/ratings?phase=pre_match&source=roster_open',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-1',
          'x-match-participant-id': 'participant-guest',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('maps temporary-unavailable and access-denied responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            autoRetryScheduled: true,
            manualRetryAvailable: true,
            matchId: 'match-2',
            message: 'Temporary outage',
            messageCode: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE',
            nextAutoRetrySeconds: 15,
            panelState: 'temporarily_unavailable',
            phase: 'in_match',
            retryable: true,
            status: 'temporary_unavailable'
          }),
          { status: 503 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
            message: 'Forbidden'
          }),
          { status: 403 }
        )
      );

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-2',
        phase: 'in_match',
        sessionContext: {
          participantId: 'participant-2',
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        source: 'panel_open'
      })
    ).resolves.toMatchObject({
      kind: 'temporary_unavailable',
      retryable: true
    });

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-2',
        phase: 'pre_match',
        sessionContext: {
          participantId: 'participant-2',
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        source: 'manual_retry'
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_PARTICIPANT_RATINGS_FORBIDDEN',
      kind: 'access_denied',
      message: 'Forbidden'
    });
  });

  it('uses default access-denied messaging and throws for unexpected responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-3',
        phase: 'in_match',
        sessionContext: {
          participantId: 'participant-3',
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        source: 'panel_refresh'
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_PARTICIPANT_RATINGS_ACCESS_DENIED',
      kind: 'access_denied',
      message: 'Match participant ratings are currently unavailable.'
    });

    await expect(
      getMatchParticipantRatingsView({
        matchId: 'match-3',
        phase: 'pre_match',
        sessionContext: {
          participantId: 'participant-3',
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        source: 'roster_open'
      })
    ).rejects.toThrow(/Unexpected match participant ratings response/i);
  });
});
