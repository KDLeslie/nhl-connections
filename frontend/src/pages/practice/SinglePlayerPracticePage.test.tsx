/* Purpose: Verify UC-30 single-player practice page startup, restore, rejection, completion, and exit behaviors. */
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SinglePlayerPracticePage } from './SinglePlayerPracticePage';

const activeAttemptState = {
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
  practiceAttemptId: 'practice-1',
  startPlayer: {
    displayName: 'Start Skater',
    playerId: 'player-start'
  },
  status: 'active' as const,
  stepCount: 0
};

const completedAttemptState = {
  chain: [
    {
      displayName: 'Start Skater',
      playerId: 'player-start'
    },
    {
      displayName: 'Middle Skater',
      playerId: 'player-middle'
    },
    {
      displayName: 'Finish Skater',
      playerId: 'player-finish'
    }
  ],
  completionResult: {
    completedAt: '2026-03-27T12:05:00.000Z',
    shortestPathLength: 2,
    stepCount: 2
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
    displayName: 'Start Skater',
    playerId: 'player-start'
  },
  status: 'completed' as const,
  stepCount: 2
};

describe('SinglePlayerPracticePage', () => {
  it('renders access guidance when no session context is available', async () => {
    const user = userEvent.setup();
    const onContinueAsGuest = vi.fn();
    const onContinueAsRegistered = vi.fn();

    render(
      <SinglePlayerPracticePage
        onContinueAsGuest={onContinueAsGuest}
        onContinueAsRegistered={onContinueAsRegistered}
      />
    );

    expect(screen.getByTestId('practice-access-card')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /play as guest/i }));
    await user.click(screen.getByRole('button', { name: /^login$/i }));

    expect(onContinueAsGuest).toHaveBeenCalledTimes(1);
    expect(onContinueAsRegistered).toHaveBeenCalledTimes(1);
  });

  it('auto-starts a new practice attempt, renders the in-progress state, and handles structured rejection plus active exit', async () => {
    const user = userEvent.setup();
    const onActiveExit = vi.fn();
    const onPracticeAttemptChange = vi.fn();
    const startPractice = vi.fn().mockResolvedValue({
      attemptState: activeAttemptState,
      kind: 'started',
      shortestPathLengthRevealed: false
    });
    const submitConnection = vi.fn().mockResolvedValue({
      kind: 'rejected',
      message: 'That player is not a teammate of the current skater.',
      nextStep: 'submit_valid_teammate',
      progressUnchanged: true,
      reasonCategory: 'not_teammate',
      stateChanged: false,
      submissionOutcome: 'rejected_not_teammate'
    });
    const exitPractice = vi.fn().mockResolvedValue({
      completionShown: false,
      kind: 'exited',
      practiceAttemptId: 'practice-1',
      status: 'abandoned'
    });

    render(
      <SinglePlayerPracticePage
        exitPractice={exitPractice}
        onActiveExit={onActiveExit}
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
        startPractice={startPractice}
        submitConnection={submitConnection}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-start-player-card')).toHaveTextContent('Start Skater');
    });
    expect(screen.getByTestId('practice-end-player-card')).toHaveTextContent('Finish Skater');
    expect(screen.getByTestId('practice-current-player-card')).toHaveTextContent('Start Skater');
    expect(screen.getByTestId('practice-step-count-card')).toHaveTextContent('0');
    expect(
      within(screen.getByTestId('practice-start-player-card')).getByAltText('Start Skater headshot')
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('practice-end-player-card')).getByAltText('Finish Skater headshot')
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('practice-connection-chain')).getByAltText('Start Skater headshot')
    ).toBeInTheDocument();
    expect(onPracticeAttemptChange).toHaveBeenCalledWith('practice-1');

    await user.type(screen.getByLabelText(/next teammate/i), 'Wrong Player');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-error')).toHaveTextContent(/not a teammate/i);
    });

    await user.click(screen.getByRole('button', { name: /exit practice/i }));

    await waitFor(() => {
      expect(onPracticeAttemptChange).toHaveBeenCalledWith(null);
    });
    expect(onActiveExit).toHaveBeenCalledTimes(1);
  });

  it('shows multiplayer-style player suggestions and submits the selected canonical player', async () => {
    const user = userEvent.setup();
    const searchPlayers = vi.fn().mockResolvedValue([
      {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        position: 'L',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      }
    ]);
    const submitConnection = vi.fn().mockResolvedValue({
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
      completionResult: null,
      currentPlayer: {
        displayName: 'Leon Draisaitl',
        playerId: '8477934'
      },
      kind: 'accepted',
      stepCount: 1,
      submissionOutcome: 'accepted'
    });

    render(
      <SinglePlayerPracticePage
        searchPlayers={searchPlayers}
        sessionContext={{
          guestSessionId: 'guest-search-practice',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={submitConnection}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Leon');

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-suggestions')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('option', { name: /leon draisaitl/i }));

    await waitFor(() => {
      expect(submitConnection).toHaveBeenCalledWith({
        practiceAttemptId: 'practice-1',
        sessionContext: {
          guestSessionId: 'guest-search-practice',
          playerType: 'guest_user'
        },
        submittedCanonicalPlayerId: '8477934',
        submittedPlayerText: 'Leon Draisaitl'
      });
    });
  });

  it('dismisses practice player suggestions on escape and outside clicks', async () => {
    const user = userEvent.setup();
    const searchPlayers = vi.fn().mockResolvedValue([
      {
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        position: 'L',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      }
    ]);

    render(
      <SinglePlayerPracticePage
        searchPlayers={searchPlayers}
        sessionContext={{
          guestSessionId: 'guest-dismiss-practice',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn()}
      />
    );

    const input = await screen.findByLabelText(/next teammate/i);

    await user.type(input, 'Leon');
    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-suggestions')).toBeInTheDocument();
    });

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByTestId('practice-submission-suggestions')).not.toBeInTheDocument();
    });

    await user.clear(input);
    await user.type(input, 'Leon');
    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-suggestions')).toBeInTheDocument();
    });

    fireEvent.mouseDown(document.body);
    await waitFor(() => {
      expect(screen.queryByTestId('practice-submission-suggestions')).not.toBeInTheDocument();
    });
  });

  it(
    'resolves exact candidates from visible and cached search results and tolerates cache maintenance branches',
    async () => {
      const user = userEvent.setup();
      const sessionContext = {
        guestSessionId: 'guest-cache-practice',
        playerType: 'guest_user' as const
      };
      const searchPlayers = vi.fn().mockImplementation((_, query: string) => {
        if (query === 'Zach') {
          return Promise.resolve([
            {
              canonicalPlayerId: '8478402',
              displayName: 'Zach Hyman',
              teamDisplayName: 'Edmonton Oilers'
            }
          ]);
        }

        if (query === 'Leon' || query === 'Leon Draisaitl') {
          return Promise.resolve([
            {
              canonicalPlayerId: '8477934',
              displayName: 'Leon Draisaitl',
              teamDisplayName: 'Edmonton Oilers'
            }
          ]);
        }

        if (query === 'Leonz') {
          return Promise.reject(new Error('search unavailable'));
        }

        return Promise.resolve([]);
      });
      const submitConnection = vi.fn().mockResolvedValue({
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
        kind: 'accepted',
        stepCount: 1,
        submissionOutcome: 'accepted'
      });

      render(
        <SinglePlayerPracticePage
          searchPlayers={searchPlayers}
          sessionContext={sessionContext}
          startPractice={vi.fn().mockResolvedValue({
            attemptState: activeAttemptState,
            kind: 'started',
            shortestPathLengthRevealed: false
          })}
          submitConnection={submitConnection}
        />
      );

      const input = await screen.findByLabelText(/next teammate/i);

      fireEvent.change(input, {
        target: {
          value: '---'
        }
      });
      await act(async () => {
        await new Promise((resolve) => {
          window.setTimeout(resolve, 120);
        });
      });
      expect(searchPlayers).not.toHaveBeenCalled();

      fireEvent.change(input, {
        target: {
          value: 'Leon Draisaitl'
        }
      });
      await waitFor(() => {
        expect(screen.getByTestId('practice-submission-suggestions')).toBeInTheDocument();
      });
      await user.click(screen.getByRole('button', { name: /submit connection/i }));
      await waitFor(() => {
        expect(submitConnection).toHaveBeenCalledWith({
          practiceAttemptId: 'practice-1',
          sessionContext,
          submittedCanonicalPlayerId: '8477934',
          submittedPlayerText: 'Leon Draisaitl'
        });
      });

      submitConnection.mockClear();

      fireEvent.change(input, {
        target: {
          value: 'Zach'
        }
      });
      await waitFor(() => {
        expect(searchPlayers).toHaveBeenCalledWith(
          'practice-1',
          'Zach',
          sessionContext
        );
      });

      fireEvent.change(input, {
        target: {
          value: 'Leon'
        }
      });
      await waitFor(() => {
        expect(searchPlayers).toHaveBeenCalledWith(
          'practice-1',
          'Leon',
          sessionContext
        );
      });

      fireEvent.keyDown(document, {
        key: 'Escape'
      });
      await waitFor(() => {
        expect(screen.queryByTestId('practice-submission-suggestions')).not.toBeInTheDocument();
      });

      fireEvent.change(input, {
        target: {
          value: 'Leon Draisaitl'
        }
      });
      await waitFor(() => {
        expect(searchPlayers).toHaveBeenCalledWith('practice-1', 'Leon Draisaitl', sessionContext);
      });
      fireEvent.mouseDown(document.body);
      await waitFor(() => {
        expect(screen.queryByTestId('practice-submission-suggestions')).not.toBeInTheDocument();
      });
      await user.click(screen.getByRole('button', { name: /submit connection/i }));
      await waitFor(() => {
        expect(submitConnection).toHaveBeenCalledWith({
          practiceAttemptId: 'practice-1',
          sessionContext,
          submittedCanonicalPlayerId: '8477934',
          submittedPlayerText: 'Leon Draisaitl'
        });
      });

      fireEvent.change(input, {
        target: {
          value: 'Leonz'
        }
      });
      await waitFor(() => {
        expect(searchPlayers).toHaveBeenCalledWith('practice-1', 'Leonz', sessionContext);
      });
      await waitFor(() => {
        expect(screen.queryByTestId('practice-submission-suggestions')).not.toBeInTheDocument();
      });

      for (let index = 0; index <= 30; index += 1) {
        fireEvent.change(input, {
          target: {
            value: `Cache ${index}`
          }
        });
        await waitFor(() => {
          expect(searchPlayers).toHaveBeenCalledWith(
            'practice-1',
            `Cache ${index}`,
            sessionContext
          );
        });
      }
    },
    15000
  );

  it('shows retry guidance after startup failure and starts a challenge on manual retry', async () => {
    const user = userEvent.setup();
    const startPractice = vi
      .fn()
      .mockResolvedValueOnce({
        automaticAttempts: 3,
        kind: 'generation_failed',
        message: 'Playable challenge unavailable.',
        retryAction: 'manual_try_again',
        status: 'challenge_generation_failed'
      })
      .mockResolvedValueOnce({
        attemptState: activeAttemptState,
        kind: 'started',
        shortestPathLengthRevealed: false
      });

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        startPractice={startPractice}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/playable challenge unavailable/i);
    });

    await user.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(/practice challenge ready/i);
    });
  });

  it('shows the fallback startup failure when the challenge request throws unexpectedly', async () => {
    render(
      <SinglePlayerPracticePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-start-failure'
        }}
        startPractice={vi.fn().mockRejectedValue(new Error('start failed'))}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be started right now/i);
    });
  });

  it('restores an existing attempt, completes the chain, preserves completed results on exit, and starts a new challenge', async () => {
    const user = userEvent.setup();
    const getPracticeState = vi.fn().mockResolvedValue({
      attemptState: {
        ...activeAttemptState,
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
        stepCount: 1
      },
      kind: 'loaded'
    });
    const submitConnection = vi.fn().mockResolvedValue({
      attemptStatus: 'completed',
      chain: [
        {
          displayName: 'Start Skater',
          playerId: 'player-start'
        },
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
        stepCount: 2
      },
      currentPlayer: {
        displayName: 'Finish Skater',
        playerId: 'player-finish'
      },
      kind: 'accepted',
      stepCount: 2,
      submissionOutcome: 'accepted'
    });
    const startPractice = vi.fn().mockResolvedValue({
      attemptState: {
        ...activeAttemptState,
        practiceAttemptId: 'practice-2'
      },
      kind: 'started',
      shortestPathLengthRevealed: false
    });
    const onPracticeAttemptChange = vi.fn();

    render(
      <SinglePlayerPracticePage
        getPracticeState={getPracticeState}
        initialPracticeAttemptId="practice-restore"
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-restore',
          playerType: 'guest_user'
        }}
        startPractice={startPractice}
        submitConnection={submitConnection}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-current-player-card')).toHaveTextContent('Mid Skater');
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Finish Skater');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-completion-panel')).toBeInTheDocument();
    });
    expect(screen.getByTestId('practice-status-message')).toHaveTextContent(/challenge complete/i);
    expect(screen.queryByRole('button', { name: /keep results visible/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start new challenge/i }));

    await waitFor(() => {
      expect(onPracticeAttemptChange).toHaveBeenCalledWith('practice-2');
    });
  });

  it('falls back to restart guidance when restoring a practice attempt fails unexpectedly', async () => {
    const onPracticeAttemptChange = vi.fn();

    render(
      <SinglePlayerPracticePage
        getPracticeState={vi.fn().mockRejectedValue(new Error('restore failed'))}
        initialPracticeAttemptId="practice-broken"
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-restore-failure',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be restored/i);
    });
    expect(onPracticeAttemptChange).toHaveBeenCalledWith(null);
  });

  it('clears the routed attempt id when the server reports the practice attempt is missing', async () => {
    const onPracticeAttemptChange = vi.fn();

    render(
      <SinglePlayerPracticePage
        getPracticeState={vi.fn().mockResolvedValue({
          errorCode: 'practice_attempt_not_found',
          kind: 'not_found',
          message: 'That practice attempt could not be found.'
        })}
        initialPracticeAttemptId="practice-missing"
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-missing-attempt',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/could not be found/i);
    });
    expect(onPracticeAttemptChange).toHaveBeenCalledWith(null);
  });

  it('restores a completed practice attempt with the stored solution steps already visible', async () => {
    render(
      <SinglePlayerPracticePage
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: {
            ...completedAttemptState,
            chain: [
              {
                displayName: 'Start Skater',
                playerId: 'player-start'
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
            stepCount: 1
          },
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        onPracticeAttemptChange={vi.fn()}
        sessionContext={{
          guestSessionId: 'guest-completed-state',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-completion-panel')).toBeInTheDocument();
    });

    const completionPanel = screen.getByTestId('practice-completion-panel');

    expect(completionPanel).toHaveTextContent('Your Connections');
    expect(completionPanel).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    expect(screen.queryByTestId('practice-submission-form')).not.toBeInTheDocument();
  });

  it('gives up an active attempt, reveals the optimal solution automatically, and blocks further play', async () => {
    const user = userEvent.setup();
    const giveUpPractice = vi.fn().mockResolvedValue({
      attemptState: {
        ...activeAttemptState,
        completionResult: {
          completedAt: '2026-03-29T12:05:00.000Z',
          outcome: 'gave_up',
          shortestPathLength: 2,
          stepCount: 0
        },
        status: 'completed'
      },
      kind: 'given_up'
    });
    const getPracticeFullPath = vi.fn().mockResolvedValue({
      attemptId: 'practice-1',
      displayLatencyMs: 33,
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
          displayName: 'Middle Skater',
          overlapSeasonContext: '2025-2026',
          playerId: 'player-middle',
          sequenceIndex: 1,
          teamContext: 'Edmonton Oilers'
        },
        {
          displayName: 'Finish Skater',
          overlapSeasonContext: '2025-2026',
          playerId: 'player-finish',
          sequenceIndex: 2,
          teamContext: 'Edmonton Oilers'
        }
      ],
      fullSequenceVisible: true,
      kind: 'available',
      orderIndicatorMode: 'explicit_sequence_index',
      pathStatus: 'available',
      startPlayer: {
        displayName: 'Start Skater',
        playerId: 'player-start'
      }
    });

    render(
      <SinglePlayerPracticePage
        getPracticeFullPath={getPracticeFullPath}
        giveUpPractice={giveUpPractice}
        sessionContext={{
          guestSessionId: 'guest-give-up-page',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^give up$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-completion-panel')).toHaveTextContent(
        'You gave up before reaching Finish Skater.'
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('practice-full-path-list')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('practice-submission-form')).not.toBeInTheDocument();
    expect(giveUpPractice).toHaveBeenCalledWith({
      practiceAttemptId: 'practice-1',
      sessionContext: {
        guestSessionId: 'guest-give-up-page',
        playerType: 'guest_user'
      }
    });
    expect(getPracticeFullPath).toHaveBeenCalledWith('practice-1', {
      guestSessionId: 'guest-give-up-page',
      playerType: 'guest_user'
    });
  });

  it('updates the page when give-up resolves after the attempt has already become inactive', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        giveUpPractice={vi.fn().mockResolvedValue({
          completionResult: {
            completedAt: '2026-03-29T12:05:00.000Z',
            outcome: 'solved',
            shortestPathLength: 2,
            stepCount: 2
          },
          errorCode: 'practice_attempt_not_active',
          kind: 'attempt_not_active',
          message: 'This practice attempt is no longer active.',
          status: 'completed'
        })}
        sessionContext={{
          guestSessionId: 'guest-give-up-inactive',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^give up$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        'This practice attempt is no longer active.'
      );
    });
    expect(screen.getByTestId('practice-completion-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('practice-submission-form')).not.toBeInTheDocument();
  });

  it('clears the routed attempt id when give-up reports that the practice attempt is missing', async () => {
    const user = userEvent.setup();
    const onPracticeAttemptChange = vi.fn();

    render(
      <SinglePlayerPracticePage
        giveUpPractice={vi.fn().mockResolvedValue({
          errorCode: 'practice_attempt_not_found',
          kind: 'not_found',
          message: 'That practice attempt is no longer available.'
        })}
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-give-up-missing',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^give up$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        'That practice attempt is no longer available.'
      );
    });
    expect(onPracticeAttemptChange).toHaveBeenCalledWith(null);
  });

  it('shows a fallback error message when give-up fails unexpectedly', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        giveUpPractice={vi.fn().mockRejectedValue(new Error('give-up failed'))}
        sessionContext={{
          guestSessionId: 'guest-give-up-failure',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^give up$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        'The practice attempt could not be given up right now. Please try again.'
      );
    });
  });

  it('loads, retries, and closes the full-path review for completed practice attempts', async () => {
    const user = userEvent.setup();
    const getPracticeFullPath = vi
      .fn()
      .mockResolvedValueOnce({
        attemptEligibilityUnchanged: true,
        attemptId: 'practice-completed',
        interruptionRecoverable: true,
        kind: 'temporary_unavailable',
        message: 'The optimal solution is temporarily unavailable. Please retry.',
        nextStep: 'retry_manually',
        pathStatus: 'temporary_unavailable',
        retryEligible: true,
        showPath: false
      })
      .mockResolvedValueOnce({
        attemptId: 'practice-completed',
        displayLatencyMs: 74,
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
            displayName: 'Middle Skater',
            overlapSeasonContext: '2025-2026',
            playerId: 'player-middle',
            sequenceIndex: 1,
            teamContext: 'Edmonton Oilers'
          },
          {
            displayName: 'Finish Skater',
            overlapSeasonContext: '2025-2026',
            playerId: 'player-finish',
            sequenceIndex: 2,
            teamContext: 'Edmonton Oilers'
          }
        ],
        fullSequenceVisible: true,
        kind: 'available',
        orderIndicatorMode: 'explicit_sequence_index',
        pathStatus: 'available',
        startPlayer: {
          displayName: 'Start Skater',
          playerId: 'player-start'
        }
      });
    const closePracticeFullPath = vi.fn().mockResolvedValue({
      attemptId: 'practice-completed',
      kind: 'closed',
      message: 'Full path review closed.',
      pathStatus: 'closed',
      stateChanged: false
    });

    render(
      <SinglePlayerPracticePage
        closePracticeFullPath={closePracticeFullPath}
        getPracticeFullPath={getPracticeFullPath}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-completion-panel')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i);
    });

    await user.click(screen.getByRole('button', { name: /retry optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-full-path-list')).toBeInTheDocument();
    });
    expect(screen.getByText(/Loaded in 74ms/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close optimal solution/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('practice-full-path-list')).not.toBeInTheDocument();
    });
    expect(closePracticeFullPath).toHaveBeenCalledWith('practice-completed', {
      guestSessionId: 'guest-full-path',
      playerType: 'guest_user'
    });
  });

  it('closes the full-path review even if the close request fails', async () => {
    const user = userEvent.setup();
    const closePracticeFullPath = vi.fn().mockRejectedValue(new Error('close failed'));

    render(
      <SinglePlayerPracticePage
        closePracticeFullPath={closePracticeFullPath}
        getPracticeFullPath={vi.fn().mockResolvedValue({
          attemptId: 'practice-completed',
          displayLatencyMs: 74,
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
          kind: 'available',
          orderIndicatorMode: 'explicit_sequence_index',
          pathStatus: 'available',
          startPlayer: {
            displayName: 'Start Skater',
            playerId: 'player-start'
          }
        })}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path-close-error',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-full-path-list')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /close optimal solution/i }));

    await waitFor(() => {
      expect(screen.queryByTestId('practice-full-path-list')).not.toBeInTheDocument();
    });
    expect(closePracticeFullPath).toHaveBeenCalledWith('practice-completed', {
      guestSessionId: 'guest-full-path-close-error',
      playerType: 'guest_user'
    });
  });

  it('hides the full-path view and surfaces the returned message when retrieval resolves to a non-visible outcome', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        getPracticeFullPath={vi.fn().mockResolvedValue({
          attemptId: 'practice-completed',
          kind: 'closed',
          message: 'Full path review closed.',
          pathStatus: 'closed',
          stateChanged: false
        })}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path-closed',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        'Full path review closed.'
      );
    });
    expect(screen.queryByTestId('practice-full-path-panel')).not.toBeInTheDocument();
  });

  it('ignores late full-path responses after the user cancels loading', async () => {
    const user = userEvent.setup();
    let resolveFullPath!: (value: unknown) => void;
    const getPracticeFullPath = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFullPath = resolve;
        })
    );
    const closePracticeFullPath = vi.fn().mockResolvedValue({
      attemptId: 'practice-completed',
      kind: 'closed',
      message: 'Full path review closed.',
      pathStatus: 'closed',
      stateChanged: false
    });

    render(
      <SinglePlayerPracticePage
        closePracticeFullPath={closePracticeFullPath}
        getPracticeFullPath={getPracticeFullPath}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/loading the authoritative optimal solution/i);
    });

    await user.click(screen.getByRole('button', { name: /cancel optimal solution/i }));

    await waitFor(() => {
      expect(screen.queryByText(/loading the authoritative optimal solution/i)).not.toBeInTheDocument();
    });

    await act(async () => {
      resolveFullPath({
        attemptId: 'practice-completed',
        displayLatencyMs: 12,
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
        kind: 'available',
        orderIndicatorMode: 'explicit_sequence_index',
        pathStatus: 'available',
        startPlayer: {
          displayName: 'Start Skater',
          playerId: 'player-start'
        }
      });
    });

    expect(screen.queryByTestId('practice-full-path-list')).not.toBeInTheDocument();
    expect(closePracticeFullPath).toHaveBeenCalledTimes(1);
  });

  it('ignores late full-path failures after the user cancels loading', async () => {
    const user = userEvent.setup();
    let rejectFullPath!: (reason?: unknown) => void;
    const getPracticeFullPath = vi.fn().mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectFullPath = reject;
        })
    );
    const closePracticeFullPath = vi.fn().mockResolvedValue({
      attemptId: 'practice-completed',
      kind: 'closed',
      message: 'Full path review closed.',
      pathStatus: 'closed',
      stateChanged: false
    });

    render(
      <SinglePlayerPracticePage
        closePracticeFullPath={closePracticeFullPath}
        getPracticeFullPath={getPracticeFullPath}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path-reject',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        /loading the authoritative optimal solution/i
      );
    });

    await user.click(screen.getByRole('button', { name: /cancel optimal solution/i }));

    await waitFor(() => {
      expect(screen.queryByText(/loading the authoritative optimal solution/i)).not.toBeInTheDocument();
    });

    await act(async () => {
      rejectFullPath(new Error('dependency failed'));
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByTestId('practice-full-path-panel')).not.toBeInTheDocument();
    expect(closePracticeFullPath).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic temporary-unavailable full-path state when retrieval throws', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        getPracticeFullPath={vi.fn().mockRejectedValue(new Error('full-path failed'))}
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: completedAttemptState,
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-completed"
        sessionContext={{
          guestSessionId: 'guest-full-path-error',
          playerType: 'guest_user'
        }}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view optimal solution/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /view optimal solution/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        /optimal solution is temporarily unavailable/i
      );
    });
    expect(screen.getByRole('button', { name: /retry optimal solution/i })).toBeInTheDocument();
  });

  it('reloads the attempt when the session changes so practice state stays session-scoped', async () => {
    const getPracticeState = vi.fn().mockResolvedValue({
      attemptState: {
        ...activeAttemptState,
        currentPlayer: {
          displayName: 'Session Two Skater',
          playerId: 'player-session-two'
        }
      },
      kind: 'loaded'
    });
    const startPractice = vi.fn().mockResolvedValue({
      attemptState: activeAttemptState,
      kind: 'started',
      shortestPathLengthRevealed: false
    });
    const { rerender } = render(
      <SinglePlayerPracticePage
        getPracticeState={getPracticeState}
        sessionContext={{
          guestSessionId: 'guest-session-one',
          playerType: 'guest_user'
        }}
        startPractice={startPractice}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-current-player-card')).toHaveTextContent('Start Skater');
    });

    rerender(
      <SinglePlayerPracticePage
        getPracticeState={getPracticeState}
        initialPracticeAttemptId="practice-1"
        sessionContext={{
          guestSessionId: 'guest-session-two',
          playerType: 'guest_user'
        }}
        startPractice={startPractice}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-current-player-card')).toHaveTextContent(
        'Session Two Skater'
      );
    });
    expect(getPracticeState).toHaveBeenCalledWith('practice-1', {
      guestSessionId: 'guest-session-two',
      playerType: 'guest_user'
    });
  });

  it('renders the abandoned-attempt fallback and starts a new challenge from that state', async () => {
    const user = userEvent.setup();
    const startPractice = vi.fn().mockResolvedValue({
      attemptState: {
        ...activeAttemptState,
        practiceAttemptId: 'practice-after-abandon'
      },
      kind: 'started',
      shortestPathLengthRevealed: false
    });
    const onPracticeAttemptChange = vi.fn();

    render(
      <SinglePlayerPracticePage
        getPracticeState={vi.fn().mockResolvedValue({
          attemptState: {
            ...activeAttemptState,
            status: 'abandoned'
          },
          kind: 'loaded'
        })}
        initialPracticeAttemptId="practice-abandoned"
        onPracticeAttemptChange={onPracticeAttemptChange}
        sessionContext={{
          guestSessionId: 'guest-abandoned',
          playerType: 'guest_user'
        }}
        startPractice={startPractice}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-abandoned-state')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /start new challenge/i }));

    await waitFor(() => {
      expect(onPracticeAttemptChange).toHaveBeenCalledWith('practice-after-abandon');
    });
  });

  it('shows an exit error message when the practice attempt cannot be exited', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        exitPractice={vi.fn().mockRejectedValue(new Error('exit failed'))}
        sessionContext={{
          guestSessionId: 'guest-exit-failure',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /exit practice/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /could not be exited right now/i
      );
    });
  });

  it('shows the exit access message when the server refuses the exit request', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        exitPractice={vi.fn().mockResolvedValue({
          errorCode: 'practice_attempt_forbidden',
          kind: 'access_denied',
          message: 'Sign in again before exiting this practice.',
          recoveryAction: 'relogin'
        })}
        sessionContext={{
          guestSessionId: 'guest-exit-denied',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /exit practice/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /sign in again before exiting this practice/i
      );
    });
  });

  it('keeps completed results visible when exit returns a completed status', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        exitPractice={vi.fn().mockResolvedValue({
          completionShown: true,
          kind: 'exited',
          practiceAttemptId: 'practice-completed',
          status: 'completed'
        })}
        sessionContext={{
          guestSessionId: 'guest-completed-exit',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /exit practice/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /completed results remain visible for this session/i
      );
    });
  });

  it('ignores blank submissions and keeps the submit handler idle until text is entered', async () => {
    const user = userEvent.setup();
    const submitConnection = vi.fn();

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          guestSessionId: 'guest-submit-empty',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={submitConnection}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    expect(submitConnection).not.toHaveBeenCalled();
  });

  it('shows the active accepted-submission message and advances the current player', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          guestSessionId: 'guest-submit-accepted',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn().mockResolvedValue({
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
          completionResult: null,
          currentPlayer: {
            displayName: 'Mid Skater',
            playerId: 'player-mid'
          },
          kind: 'accepted',
          stepCount: 1,
          submissionOutcome: 'accepted'
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Mid Skater');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /mid skater accepted/i
      );
    });
    expect(screen.getByTestId('practice-current-player-card')).toHaveTextContent('Mid Skater');
  });

  it('converts a no-longer-active submission into completed practice state', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          guestSessionId: 'guest-submit-complete',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn().mockResolvedValue({
          completionResult: {
            completedAt: '2026-03-27T12:05:00.000Z',
            shortestPathLength: 2,
            stepCount: 2
          },
          errorCode: 'practice_attempt_not_active',
          kind: 'attempt_not_active',
          message: 'This practice attempt is no longer active.',
          status: 'completed'
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Finish Skater');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-completion-panel')).toBeInTheDocument();
    });
    expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
      /no longer active/i
    );
  });

  it('shows a submit access message when the server refuses the submission', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          guestSessionId: 'guest-submit-denied',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn().mockResolvedValue({
          errorCode: 'practice_attempt_forbidden',
          kind: 'access_denied',
          message: 'Sign in again before submitting to this practice.',
          recoveryAction: 'relogin'
        })}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Finish Skater');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /sign in again before submitting/i
      );
    });
  });

  it('shows a fallback message when a submission request throws unexpectedly', async () => {
    const user = userEvent.setup();

    render(
      <SinglePlayerPracticePage
        sessionContext={{
          guestSessionId: 'guest-submit-failure',
          playerType: 'guest_user'
        }}
        startPractice={vi.fn().mockResolvedValue({
          attemptState: activeAttemptState,
          kind: 'started',
          shortestPathLengthRevealed: false
        })}
        submitConnection={vi.fn().mockRejectedValue(new Error('submit failed'))}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('practice-submission-form')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/next teammate/i), 'Finish Skater');
    await user.click(screen.getByRole('button', { name: /submit connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('practice-status-message')).toHaveTextContent(
        /could not be processed/i
      );
    });
  });
});
