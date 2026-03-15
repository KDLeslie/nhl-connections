/* Purpose: Verify UC-35 API clients map backend responses and real-time events into stable frontend unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getValidationEvidenceReference,
  mapRealtimeValidationEvent,
  submitConnectionValidation
} from './connectionValidationApi';

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

describe('connectionValidationApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps accepted, rejected, ambiguous, and unavailable submission responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonicalPlayerId: '8477934',
            evidenceSummary: {
              evidenceSource: 'derived_from_nhl_game_records',
              gameType: 'regular_season',
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            stateChanged: true,
            submissionId: 'submission-accepted',
            turnAdvanced: true
          }),
          { status: 202 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonicalPlayerId: '8483512',
            message: 'No qualifying NHL teammate overlap was found. Submit a different player name.',
            reasonCode: 'no_qualifying_teammate_overlap',
            stateChanged: false,
            submissionId: 'submission-rejected',
            turnAdvanced: false
          }),
          { status: 409 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            disambiguation: {
              candidates: [
                {
                  canonicalPlayerId: 'player-1',
                  displayName: 'John Smith'
                }
              ],
              expiresAt: '2026-03-15T18:01:00.000Z'
            },
            stateChanged: false,
            submissionId: 'submission-ambiguous',
            turnAdvanced: false
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message:
              'NHL validation is temporarily unavailable. Match progress is unchanged and you can resubmit once service recovers.',
            reasonCode: 'nhl_validation_temporarily_unavailable',
            retryContext: {
              retryMode: 'auto_retry_then_manual',
              stateExpectation: 'match_progress_unchanged'
            },
            stateChanged: false,
            submissionId: 'submission-unavailable',
            turnAdvanced: false
          }),
          { status: 503 }
        )
      );

    await expect(
      submitConnectionValidation(
        'match-1',
        {
          submissionId: 'submission-accepted',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'accepted',
      submissionId: 'submission-accepted'
    });
    await expect(
      submitConnectionValidation(
        'match-1',
        {
          submissionId: 'submission-rejected',
          submittedPlayerText: 'Matt Savoie',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'rejected',
      reasonCode: 'no_qualifying_teammate_overlap'
    });
    await expect(
      submitConnectionValidation(
        'match-1',
        {
          submissionId: 'submission-ambiguous',
          submittedPlayerText: 'John Smith',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'ambiguous'
    });
    await expect(
      submitConnectionValidation(
        'match-1',
        {
          submissionId: 'submission-unavailable',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'validation_unavailable'
    });
  });

  it('maps evidence-reference success, forbidden, and not-found responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            acceptedPlayerId: '8477934',
            evidenceSource: 'derived_from_nhl_game_records',
            gameType: 'regular_season',
            recordedAt: '2026-03-15T18:00:00.000Z',
            seasonLabel: '2025-2026',
            submissionId: 'submission-accepted',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22',
            validationStatus: 'accepted'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'validation_evidence_forbidden',
            message: 'Forbidden.'
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'validation_evidence_not_found',
            message: 'Missing.'
          }),
          { status: 404 }
        )
      );

    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', registeredSession)
    ).resolves.toMatchObject({
      kind: 'evidence_reference',
      teamId: '22'
    });
    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', registeredSession)
    ).resolves.toMatchObject({
      kind: 'forbidden'
    });
    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', registeredSession)
    ).resolves.toMatchObject({
      kind: 'not_found'
    });
  });

  it('falls back to default evidence error messages when the error payload is malformed', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }));

    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', registeredSession)
    ).resolves.toMatchObject({
      kind: 'forbidden',
      message: 'You are not allowed to review this evidence reference.'
    });

    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', registeredSession)
    ).resolves.toMatchObject({
      kind: 'not_found',
      message: 'No evidence reference exists for this submission.'
    });
  });

  it('supports guest/admin headers and throws on unexpected response codes', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    fetchSpy
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonicalPlayerId: '8477934',
            evidenceSummary: {
              evidenceSource: 'derived_from_nhl_game_records',
              gameType: 'regular_season',
              seasonLabel: '2025-2026',
              teamId: '22'
            },
            stateChanged: true,
            submissionId: 'submission-guest',
            turnAdvanced: true
          }),
          { status: 202 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'nope' }), { status: 418 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'validation_evidence_forbidden',
            message: 'Denied.'
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'nope' }), { status: 418 }));

    await expect(
      submitConnectionValidation(
        'match-guest',
        {
          submissionId: 'submission-guest',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        {
          guestSessionId: 'guest-1',
          participantId: 'participant-guest',
          playerType: 'guest_user'
        }
      )
    ).resolves.toMatchObject({
      kind: 'accepted'
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-guest/submissions',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-guest-session-id': 'guest-1',
          'x-match-participant-id': 'participant-guest',
          'x-player-role': 'guest_user'
        })
      })
    );

    await expect(
      submitConnectionValidation(
        'match-1',
        {
          submissionId: 'submission-weird',
          submittedPlayerText: 'Nope',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).rejects.toThrow(/Unexpected connection validation response/u);

    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', {
        playerType: 'admin'
      })
    ).resolves.toMatchObject({
      kind: 'forbidden'
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(
      3,
      '/api/matches/match-1/submissions/submission-accepted/evidence-reference',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-player-role': 'admin'
        })
      })
    );

    await expect(
      getValidationEvidenceReference('match-1', 'submission-accepted', {
        participantId: 'participant-admin',
        playerType: 'admin'
      })
    ).rejects.toThrow(/Unexpected validation evidence response/u);
  });

  it('maps realtime events into frontend validation result unions', () => {
    expect(
      mapRealtimeValidationEvent({
        canonicalPlayerId: '8477934',
        evidenceSummary: {
          evidenceSource: 'derived_from_nhl_game_records',
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamId: '22'
        },
        participantId: 'participant-1',
        stateChanged: true,
        submissionId: 'submission-accepted',
        turnAdvanced: true,
        validationStatus: 'accepted'
      })
    ).toMatchObject({
      kind: 'accepted'
    });
    expect(
      mapRealtimeValidationEvent({
        disambiguation: {
          candidates: [],
          expiresAt: '2026-03-15T18:01:00.000Z'
        },
        participantId: 'participant-1',
        stateChanged: false,
        submissionId: 'submission-ambiguous',
        turnAdvanced: false,
        validationStatus: 'ambiguous'
      })
    ).toMatchObject({
      kind: 'ambiguous'
    });
    expect(
      mapRealtimeValidationEvent({
        participantId: 'participant-1',
        stateChanged: false,
        submissionId: 'submission-ambiguous-default',
        turnAdvanced: false,
        validationStatus: 'ambiguous'
      })
    ).toMatchObject({
      disambiguation: {
        candidates: [],
        expiresAt: ''
      }
    });
    expect(
      mapRealtimeValidationEvent({
        participantId: 'participant-1',
        stateChanged: false,
        submissionId: 'submission-unavailable',
        turnAdvanced: false,
        validationStatus: 'validation_unavailable'
      })
    ).toMatchObject({
      kind: 'validation_unavailable'
    });
    expect(
      mapRealtimeValidationEvent({
        errors: [
          {
            message: 'Custom rejection.',
            reasonCode: 'no_qualifying_teammate_overlap'
          }
        ],
        participantId: 'participant-1',
        stateChanged: false,
        submissionId: 'submission-rejected',
        turnAdvanced: false,
        validationStatus: 'rejected'
      })
    ).toMatchObject({
      kind: 'rejected',
      message: 'Custom rejection.'
    });
    expect(
      mapRealtimeValidationEvent({
        participantId: 'participant-1',
        stateChanged: true,
        submissionId: 'submission-defaults',
        turnAdvanced: true,
        validationStatus: 'accepted'
      })
    ).toMatchObject({
      evidenceSummary: {
        seasonLabel: '',
        teamId: ''
      }
    });
  });
});
