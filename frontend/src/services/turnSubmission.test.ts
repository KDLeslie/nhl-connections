/* Purpose: Verify turnSubmission API helpers map accepted, rejected, ambiguous, rate-limited, unavailable, and unexpected responses. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  resolveTurnSubmissionAmbiguity,
  submitTurnSubmission
} from './turnSubmission';

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};

describe('turnSubmission service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps accepted, ambiguous, rejected, rate-limited, and unavailable responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonicalPlayerId: '8477934',
            stateChanged: true,
            submissionId: 'submission-accepted',
            turnAdvanced: true,
            validationStatus: 'accepted'
          }),
          { status: 202 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            disambiguation: {
              candidates: [
                {
                  birthYear: 1991,
                  candidateId: 'candidate-1',
                  displayName: 'John Smith',
                  position: 'C',
                  seasonLabel: '2025-2026',
                  teamDisplayName: 'Edmonton Oilers'
                }
              ],
              expiresAt: '2026-03-15T18:01:00.000Z'
            },
            stateChanged: false,
            submissionId: 'submission-ambiguous',
            turnAdvanced: false,
            validationStatus: 'ambiguous'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errors: [
              {
                message: 'Invalid',
                reasonCode: 'invalid_submitted_player_text'
              }
            ],
            stateChanged: false,
            submissionId: 'submission-rejected',
            turnAdvanced: false,
            validationStatus: 'rejected'
          }),
          { status: 422 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            rateLimit: {
              cooldownSeconds: 15,
              currentCount: 6,
              limit: 5,
              retryAfterSeconds: 12,
              scope: 'participant_match',
              windowSeconds: 10
            },
            retryAfterSeconds: 12,
            stateChanged: false,
            submissionId: 'submission-rate-limited',
            turnAdvanced: false,
            validationStatus: 'rate_limited'
          }),
          { status: 429 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            retryContext: {
              reasonCode: 'nhl_validation_temporarily_unavailable',
              retryMode: 'auto_retry_then_manual',
              stateExpectation: 'match_progress_unchanged'
            },
            stateChanged: false,
            submissionId: 'submission-unavailable',
            turnAdvanced: false,
            validationStatus: 'validation_unavailable'
          }),
          { status: 503 }
        )
      );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-accepted',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'accepted'
    });

    await expect(
      submitTurnSubmission(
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
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-rejected',
          submittedPlayerText: 'Invalid!',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'rejected'
    });

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-rate-limited',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'rate_limited',
      retryAfterSeconds: 12,
      validationStatus: 'rate_limited'
    });

    await expect(
      submitTurnSubmission(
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

  it('uses guest headers for ambiguity-resolution requests and maps unexpected error status to rejected', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonicalPlayerId: 'candidate-1',
            stateChanged: true,
            submissionId: 'submission-ambiguous',
            turnAdvanced: true,
            validationStatus: 'accepted'
          }),
          { status: 202 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      resolveTurnSubmissionAmbiguity(
        'match-guest',
        'submission-ambiguous',
        {
          candidateId: 'candidate-1'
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
      '/api/matches/match-guest/submissions/submission-ambiguous/resolve-ambiguity',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-guest-session-id': 'guest-1',
          'x-match-participant-id': 'participant-guest',
          'x-player-role': 'guest_user'
        })
      })
    );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-unexpected',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'rejected',
      validationStatus: 'rejected'
    });
  });

  it('defaults rejected validationStatus when the backend omits it', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errors: [
            {
              message: 'Invalid',
              reasonCode: 'invalid_submitted_player_text'
            }
          ],
          stateChanged: false,
          submissionId: 'submission-rejected-no-status',
          turnAdvanced: false
        }),
        { status: 422 }
      )
    );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-rejected-no-status',
          submittedPlayerText: 'Invalid!',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      kind: 'rejected',
      validationStatus: 'rejected'
    });
  });

  it('maps stale-turn API errors into rejected results with fallback errors and expectedTurnId', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: 'stale_match_turn',
          expectedTurnId: 'turn-2',
          message: 'The submission turn is no longer current for this match.'
        }),
        { status: 409 }
      )
    );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-stale-turn',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      errors: [
        {
          reasonCode: 'stale_match_turn'
        }
      ],
      expectedTurnId: 'turn-2',
      kind: 'rejected',
      validationStatus: 'rejected'
    });
  });

  it('normalizes malformed rejected errors and keeps optional metadata when provided', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: 'fallback_reason',
          errors: [
            null,
            42,
            {
              message: '',
              reasonCode: ''
            },
            {
              message: 'Explicit reason details',
              nextStep: 'Retry on the current turn.',
              priorChainEntryId: 'chain-entry-3',
              priorOrderIndex: 3,
              reasonCode: 'duplicate_player_in_chain'
            }
          ],
          message: 'Fallback rejection message.',
          validationStatus: 'rejected'
        }),
        { status: 422 }
      )
    );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-malformed-errors',
          submittedPlayerText: 'Wayne Gretzky',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).resolves.toMatchObject({
      errors: [
        {
          message: 'Fallback rejection message.',
          reasonCode: 'fallback_reason'
        },
        {
          message: 'Explicit reason details',
          nextStep: 'Retry on the current turn.',
          priorChainEntryId: 'chain-entry-3',
          priorOrderIndex: 3,
          reasonCode: 'duplicate_player_in_chain'
        }
      ],
      kind: 'rejected',
      replacedPriorMessageGroup: false,
      stateChanged: false,
      submissionId: 'submission-unavailable',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });
  });

  it('throws on unexpected non-error statuses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(null, { status: 204 })
    );

    await expect(
      submitTurnSubmission(
        'match-1',
        {
          submissionId: 'submission-informational',
          submittedPlayerText: 'Leon Draisaitl',
          turnId: 'turn-1'
        },
        registeredSession
      )
    ).rejects.toThrow(/unexpected turn submission response/i);
  });

  it('includes submittedCanonicalPlayerId when provided in the payload', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          canonicalPlayerId: '8475786',
          stateChanged: true,
          submissionId: 'submission-canonical-fast-path',
          turnAdvanced: true,
          validationStatus: 'accepted'
        }),
        { status: 202 }
      )
    );

    await submitTurnSubmission(
      'match-1',
      {
        submissionId: 'submission-canonical-fast-path',
        submittedCanonicalPlayerId: '8475786',
        submittedPlayerText: 'Zach Hyman',
        turnId: 'turn-1'
      },
      registeredSession
    );

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/matches/match-1/submissions',
      expect.objectContaining({
        body: expect.stringContaining('"submittedCanonicalPlayerId":"8475786"')
      })
    );
  });
});
