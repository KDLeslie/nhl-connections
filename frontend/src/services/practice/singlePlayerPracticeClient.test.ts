/* Purpose: Verify UC-30 single-player practice client mappings across success, rejection, access, and error branches. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  closeSinglePlayerPracticeFullPath,
  exitSinglePlayerPractice,
  giveUpSinglePlayerPractice,
  getSinglePlayerPracticeFullPath,
  getSinglePlayerPracticeState,
  searchSinglePlayerPracticePlayers,
  startSinglePlayerPractice,
  submitSinglePlayerConnection
} from './singlePlayerPracticeClient';

describe('singlePlayerPracticeClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps start responses for success, generation failures, timeouts, and access denial', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
              }
            ],
            currentPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            endPlayer: {
              displayName: 'Finish Skater',
              playerId: 'player-finish'
            },
            practiceAttemptId: 'practice-1',
            shortestPathLengthRevealed: false,
            startPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            status: 'active',
            stepCount: 0
          }),
          {
            status: 201
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            automaticAttempts: 3,
            message: 'Playable challenge unavailable.',
            retryAction: 'manual_try_again',
            status: 'challenge_generation_failed'
          }),
          {
            status: 503
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            automaticAttempts: 1,
            message: 'Challenge generation timed out.',
            retryAction: 'manual_try_again',
            status: 'challenge_generation_timeout',
            timeoutMs: 15000
          }),
          {
            status: 504
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_session_invalid',
            message: 'Start a new guest session.'
          }),
          {
            status: 401
          }
        )
      );

    await expect(
      startSinglePlayerPractice({
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      attemptState: {
        practiceAttemptId: 'practice-1',
        stepCount: 0
      },
      kind: 'started'
    });

    await expect(
      startSinglePlayerPractice({
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      automaticAttempts: 3,
      kind: 'generation_failed'
    });

    await expect(
      startSinglePlayerPractice({
        playerType: 'registered_user',
        sessionId: 'session-1'
      })
    ).resolves.toMatchObject({
      kind: 'generation_timeout',
      timeoutMs: 15000
    });

    await expect(
      startSinglePlayerPractice({
        guestSessionId: 'guest-1',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'start_new_guest_session'
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/practice/single-player/start',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-guest-session-id': 'guest-1',
          'x-player-role': 'guest_user'
        },
        method: 'POST'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/practice/single-player/start',
      expect.objectContaining({
        headers: {
          'content-type': 'application/json',
          'x-session-id': 'session-1'
        },
        method: 'POST'
      })
    );
  });

  it('maps state loading, submissions, and exit responses across all documented result branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
              }
            ],
            completionResult: null,
            currentPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            endPlayer: {
              displayName: 'Finish Skater',
              playerId: 'player-finish'
            },
            practiceAttemptId: 'practice-restore',
            startPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            status: 'active',
            stepCount: 0
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found',
            message: 'Missing attempt.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_forbidden',
            message: 'Sign in again.'
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptStatus: 'active',
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
              },
              {
                displayName: 'Mid Skater',
                playerId: 'player-mid'
              }
            ],
            currentPlayer: {
              displayName: 'Mid Skater',
              playerId: 'player-mid'
            },
            stepCount: 1,
            submissionOutcome: 'accepted'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            message: 'That player is not recognized.',
            nextStep: 'submit_recognized_player',
            progressUnchanged: true,
            reasonCategory: 'invalid_player',
            stateChanged: false,
            submissionOutcome: 'rejected_invalid_player'
          }),
          {
            status: 400
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            completionResult: {
              completedAt: '2026-03-27T12:05:00.000Z',
              shortestPathLength: 2,
              stepCount: 2
            },
            errorCode: 'practice_attempt_not_active',
            message: 'Attempt already completed.',
            status: 'completed'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found',
            message: 'Missing attempt.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_forbidden',
            message: 'Session expired.'
          }),
          {
            status: 401
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            completionShown: false,
            practiceAttemptId: 'practice-restore',
            status: 'abandoned'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found',
            message: 'Missing attempt.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_session_invalid',
            message: 'Start a new guest session.'
          }),
          {
            status: 403
          }
        )
      );

    await expect(
      getSinglePlayerPracticeState('practice-restore', {
        guestSessionId: 'guest-2',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      attemptState: {
        practiceAttemptId: 'practice-restore',
        status: 'active'
      },
      kind: 'loaded'
    });

    await expect(
      getSinglePlayerPracticeState('practice-missing', {
        guestSessionId: 'guest-2',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'not_found'
    });

    await expect(
      getSinglePlayerPracticeState('practice-denied', {
        playerType: 'registered_user',
        sessionId: 'session-2'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'relogin'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-restore',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Mid Skater'
      })
    ).resolves.toMatchObject({
      attemptStatus: 'active',
      kind: 'accepted',
      stepCount: 1
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-restore',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Unknown'
      })
    ).resolves.toMatchObject({
      kind: 'rejected',
      reasonCategory: 'invalid_player'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-restore',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Finish Skater'
      })
    ).resolves.toMatchObject({
      kind: 'attempt_not_active',
      status: 'completed'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-missing',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Finish Skater'
      })
    ).resolves.toMatchObject({
      kind: 'not_found'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-denied',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-2'
        },
        submittedPlayerText: 'Finish Skater'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied'
    });

    await expect(
      exitSinglePlayerPractice({
        practiceAttemptId: 'practice-restore',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'exited',
      status: 'abandoned'
    });

    await expect(
      exitSinglePlayerPractice({
        practiceAttemptId: 'practice-missing',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'not_found'
    });

    await expect(
      exitSinglePlayerPractice({
        practiceAttemptId: 'practice-denied',
        sessionContext: {
          guestSessionId: 'guest-2',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'access_denied'
    });
  });

  it('maps completed practice-state payloads into the existing solution-step review shape', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          chain: [
            {
              displayName: 'Mid Skater',
              playerId: 'player-mid'
            },
            {
              displayName: 'Finish Skater',
              playerId: 'player-finish'
            }
          ],
          completionResult: {
            completedAt: '2026-03-27T12:05:00.000Z',
            shortestPathLength: 2,
            stepCount: 1
          },
          currentPlayer: {
            displayName: 'Finish Skater',
            playerId: 'player-finish'
          },
          endPlayer: {
            displayName: 'Finish Skater',
            playerId: 'player-finish'
          },
          practiceAttemptId: 'practice-completed',
          startPlayer: {
            displayName: 'Mid Skater',
            playerId: 'player-mid'
          },
          status: 'completed',
          stepCount: 1
        }),
        {
          status: 200
        }
      )
    );

    await expect(
      getSinglePlayerPracticeState('practice-completed', {
        guestSessionId: 'guest-completed',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      attemptState: {
        completionResult: {
          outcome: 'solved',
          shortestPathLength: 2,
          stepCount: 1
        },
        practiceAttemptId: 'practice-completed',
        status: 'completed',
        stepCount: 1
      },
      kind: 'loaded'
    });
  });

  it('maps give-up responses across success, inactive, missing, and access-denied branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
              }
            ],
            completionResult: {
              completedAt: '2026-03-29T12:05:00.000Z',
              outcome: 'gave_up',
              shortestPathLength: 2,
              stepCount: 0
            },
            currentPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            endPlayer: {
              displayName: 'Finish Skater',
              playerId: 'player-finish'
            },
            practiceAttemptId: 'practice-give-up',
            startPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            },
            status: 'completed',
            stepCount: 0
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            completionResult: {
              completedAt: '2026-03-29T12:05:00.000Z',
              outcome: 'solved',
              shortestPathLength: 2,
              stepCount: 2
            },
            errorCode: 'practice_attempt_not_active',
            message: 'Attempt already completed.',
            status: 'completed'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found',
            message: 'Missing attempt.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_forbidden',
            message: 'Start a new guest session.'
          }),
          {
            status: 403
          }
        )
      );

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-give-up',
        sessionContext: {
          guestSessionId: 'guest-give-up',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      attemptState: {
        completionResult: {
          outcome: 'gave_up',
          stepCount: 0
        },
        practiceAttemptId: 'practice-give-up',
        status: 'completed'
      },
      kind: 'given_up'
    });

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-completed',
        sessionContext: {
          guestSessionId: 'guest-give-up',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      completionResult: {
        outcome: 'solved'
      },
      kind: 'attempt_not_active',
      status: 'completed'
    });

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-missing',
        sessionContext: {
          guestSessionId: 'guest-give-up',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'not_found'
    });

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-denied',
        sessionContext: {
          guestSessionId: 'guest-give-up',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'start_new_guest_session'
    });
  });

  it('maps full-path retrieval and close responses across available, unavailable, temporary, and access branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'practice-full-path',
            displayLatencyMs: 92,
            endPlayer: {
              displayName: 'Finish Skater',
              playerId: 'player-finish'
            },
            fullPath: [
              {
                displayName: 'Start Skater',
                overlapSeasonContext: '2025-2026',
                playerId: 'player-start',
                sequenceIndex: 0,
                teamContext: 'Edmonton Oilers'
              },
              {
                displayName: 'Finish Skater',
                overlapSeasonContext: '2025-2026',
                playerId: 'player-finish',
                sequenceIndex: 1,
                teamContext: 'Edmonton Oilers'
              }
            ],
            fullSequenceVisible: true,
            orderIndicatorMode: 'explicit_sequence_index',
            pathStatus: 'available',
            startPlayer: {
              displayName: 'Start Skater',
              playerId: 'player-start'
            }
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'practice-full-path',
            message: 'Full path unavailable.',
            pathStatus: 'unavailable_invalid_or_incomplete',
            showPath: false
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptEligibilityUnchanged: true,
            attemptId: 'practice-full-path',
            interruptionRecoverable: true,
            message: 'Retry later.',
            nextStep: 'retry_manually',
            pathStatus: 'temporary_unavailable',
            retryEligible: true,
            showPath: false
          }),
          {
            status: 503
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_forbidden',
            message: 'Sign in again.'
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptId: 'practice-full-path',
            message: 'Full path review closed.',
            pathStatus: 'closed',
            stateChanged: false
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found',
            message: 'Missing attempt.'
          }),
          {
            status: 404
          }
        )
      );

    await expect(
      getSinglePlayerPracticeFullPath('practice-full-path', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      displayLatencyMs: 92,
      fullPath: [
        {
          playerId: 'player-start',
          sequenceIndex: 0
        },
        {
          playerId: 'player-finish',
          sequenceIndex: 1
        }
      ],
      kind: 'available',
      orderIndicatorMode: 'explicit_sequence_index'
    });

    await expect(
      getSinglePlayerPracticeFullPath('practice-unavailable', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'unavailable_invalid_or_incomplete',
      showPath: false
    });

    await expect(
      getSinglePlayerPracticeFullPath('practice-temporary', {
        playerType: 'registered_user',
        sessionId: 'session-full-path'
      })
    ).resolves.toMatchObject({
      kind: 'temporary_unavailable',
      retryEligible: true
    });

    await expect(
      getSinglePlayerPracticeFullPath('practice-denied', {
        playerType: 'registered_user',
        sessionId: 'session-full-path'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'relogin'
    });

    await expect(
      closeSinglePlayerPracticeFullPath('practice-full-path', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'closed',
      stateChanged: false
    });

    await expect(
      closeSinglePlayerPracticeFullPath('practice-missing', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'not_found'
    });
  });

  it('maps full-path not-found retrieval and close access-denied branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_not_found'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'practice_attempt_forbidden',
            message: 'Sign in again.'
          }),
          {
            status: 401
          }
        )
      );

    await expect(
      getSinglePlayerPracticeFullPath('practice-missing', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });

    await expect(
      closeSinglePlayerPracticeFullPath('practice-denied', {
        playerType: 'registered_user',
        sessionId: 'session-full-path'
      })
    ).resolves.toMatchObject({
      kind: 'access_denied',
      recoveryAction: 'relogin'
    });
  });

  it('uses the default close not-found message when the server omits one', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          errorCode: 'practice_attempt_not_found'
        }),
        {
          status: 404
        }
      )
    );

    await expect(
      closeSinglePlayerPracticeFullPath('practice-missing', {
        guestSessionId: 'guest-full-path',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      errorCode: 'practice_attempt_not_found',
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });
  });

  it('throws for unexpected start, state, full-path, submission, give-up, close, and exit responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 418 }));

    await expect(
      startSinglePlayerPractice({
        playerType: 'registered_user',
        sessionId: 'session-3'
      })
    ).rejects.toThrow(/Unexpected single-player practice start response/i);

    await expect(
      getSinglePlayerPracticeState('practice-1', {
        playerType: 'registered_user',
        sessionId: 'session-3'
      })
    ).rejects.toThrow(/Unexpected single-player practice state response/i);

    await expect(
      getSinglePlayerPracticeFullPath('practice-1', {
        playerType: 'registered_user',
        sessionId: 'session-3'
      })
    ).rejects.toThrow(/Unexpected single-player practice full-path response/i);

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        },
        submittedPlayerText: 'Player'
      })
    ).rejects.toThrow(/Unexpected single-player practice submission response/i);

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        }
      })
    ).rejects.toThrow(/Unexpected single-player practice give-up response/i);

    await expect(
      closeSinglePlayerPracticeFullPath('practice-1', {
        playerType: 'registered_user',
        sessionId: 'session-3'
      })
    ).rejects.toThrow(/Unexpected single-player practice full-path close response/i);

    await expect(
      exitSinglePlayerPractice({
        practiceAttemptId: 'practice-1',
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-3'
        }
      })
    ).rejects.toThrow(/Unexpected single-player practice exit response/i);
  });

  it('maps player-search responses and includes submittedCanonicalPlayerId when provided', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                canonicalPlayerId: '8477934',
                displayName: 'Leon Draisaitl',
                position: 'L',
                seasonLabel: '2025-2026',
                teamDisplayName: 'Edmonton Oilers'
              }
            ]
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            attemptStatus: 'active',
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
              },
              {
                displayName: 'Leon Draisaitl',
                playerId: '8477934'
              }
            ],
            currentPlayer: {
              displayName: 'Leon Draisaitl',
              playerId: '8477934'
            },
            stepCount: 1,
            submissionOutcome: 'accepted'
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      searchSinglePlayerPracticePlayers(
        'practice-1',
        'leon',
        {
          guestSessionId: 'guest-search',
          playerType: 'guest_user'
        }
      )
    ).resolves.toEqual([
      {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        position: 'L',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      }
    ]);

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-1',
        sessionContext: {
          guestSessionId: 'guest-search',
          playerType: 'guest_user'
        },
        submittedCanonicalPlayerId: '8477934',
        submittedPlayerText: 'Leon Draisaitl'
      })
    ).resolves.toMatchObject({
      attemptStatus: 'active',
      kind: 'accepted',
      stepCount: 1
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/practice/single-player/practice-1/player-search?q=leon',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-search',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/practice/single-player/practice-1/submissions',
      expect.objectContaining({
        body: JSON.stringify({
          submittedCanonicalPlayerId: '8477934',
          submittedPlayerText: 'Leon Draisaitl'
        }),
        headers: {
          'content-type': 'application/json',
          'x-guest-session-id': 'guest-search',
          'x-player-role': 'guest_user'
        },
        method: 'POST'
      })
    );
  });

  it('throws a stable error when player search returns an undocumented response shape', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: 'Unexpected status.'
        }),
        {
          status: 202
        }
      )
    );

    await expect(
      searchSinglePlayerPracticePlayers(
        'practice-1',
        'leon',
        {
          guestSessionId: 'guest-search',
          playerType: 'guest_user'
        }
      )
    ).rejects.toThrow(/Unexpected single-player practice player search response/i);
  });

  it('omits the query string for undefined search input and falls back to an empty candidate list for malformed success payloads', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: {
            canonicalPlayerId: '8477934'
          }
        }),
        {
          status: 200
        }
      )
    );

    await expect(
      searchSinglePlayerPracticePlayers(
        'practice-1',
        undefined as unknown as string,
        {
          guestSessionId: 'guest-search',
          playerType: 'guest_user'
        }
      )
    ).resolves.toEqual([]);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/practice/single-player/practice-1/player-search',
      expect.objectContaining({
        headers: {
          'x-guest-session-id': 'guest-search',
          'x-player-role': 'guest_user'
        },
        method: 'GET'
      })
    );
  });

  it('uses fallback messaging when submit, give-up, and exit errors omit optional fields', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ errorCode: 'practice_attempt_not_active' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ errorCode: 'practice_attempt_not_active' }), { status: 409 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 404 }));

    await expect(
      startSinglePlayerPractice({
        guestSessionId: 'guest-fallback',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      errorCode: 'practice_session_invalid',
      kind: 'access_denied',
      message: 'Single-player practice access is currently unavailable.'
    });

    await expect(
      getSinglePlayerPracticeState('practice-missing', {
        guestSessionId: 'guest-fallback',
        playerType: 'guest_user'
      })
    ).resolves.toMatchObject({
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-fallback',
        sessionContext: {
          guestSessionId: 'guest-fallback',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Fallback Player'
      })
    ).resolves.toMatchObject({
      kind: 'attempt_not_active',
      message: 'This practice attempt is no longer active.',
      status: 'completed'
    });

    await expect(
      submitSinglePlayerConnection({
        practiceAttemptId: 'practice-missing',
        sessionContext: {
          guestSessionId: 'guest-fallback',
          playerType: 'guest_user'
        },
        submittedPlayerText: 'Fallback Player'
      })
    ).resolves.toMatchObject({
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-inactive',
        sessionContext: {
          guestSessionId: 'guest-fallback',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      completionResult: null,
      kind: 'attempt_not_active',
      message: 'This practice attempt is no longer active.',
      status: 'completed'
    });

    await expect(
      exitSinglePlayerPractice({
        practiceAttemptId: 'practice-missing',
        sessionContext: {
          guestSessionId: 'guest-fallback',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });

    await expect(
      giveUpSinglePlayerPractice({
        practiceAttemptId: 'practice-give-up-missing',
        sessionContext: {
          guestSessionId: 'guest-fallback',
          playerType: 'guest_user'
        }
      })
    ).resolves.toMatchObject({
      kind: 'not_found',
      message: 'That practice attempt is no longer available.'
    });
  });
});
