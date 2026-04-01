/* Purpose: Verify TurnSubmissionPanel idle, accepted, ambiguous, rejected, and unavailable rendering branches. */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as matchTurnStateService from '../../services/matchTurnState';
import * as profileApiClient from '../../services/profileApiClient';
import * as timeoutApiService from '../../services/timeout/timeoutApi';
import * as turnSubmissionService from '../../services/turnSubmission';
import { TurnSubmissionPanel } from './TurnSubmissionPanel';

vi.mock('../chain-panel/ChainPanel', () => ({
  ChainPanel(props: { refreshToken?: number | string }) {
    return <section data-testid="chain-panel">Chain Panel {String(props.refreshToken ?? '')}</section>;
  }
}));

vi.mock('../lobby-chat/LobbyChatPanel/LobbyChatPanel', () => ({
  LobbyChatPanel() {
    return <section data-testid="lobby-chat-panel">Lobby Chat Panel</section>;
  }
}));

const registeredSession = {
  participantId: 'participant-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-1'
};
const guestSession = {
  guestSessionId: 'guest-1',
  participantId: 'participant-1',
  playerType: 'guest_user' as const
};

const defaultTurnState = {
  currentParticipantId: 'participant-1',
  currentParticipantLabel: 'Home Submitter',
  currentPlayer: {
    canonicalPlayerId: '8478402',
    displayName: 'Connor McDavid'
  },
  isCurrentUsersTurn: true,
  participants: [
    {
      isCurrentTurn: true,
      participantId: 'participant-1',
      playerLabel: 'Home Submitter'
    },
    {
      isCurrentTurn: false,
      participantId: 'participant-2',
      playerLabel: 'Away Opponent'
    }
  ],
  recentPlayers: [],
  startingPlayer: {
    canonicalPlayerId: '8478402',
    displayName: 'Connor McDavid'
  },
  turnId: 'turn-1'
};
const timeoutEndedResult = {
  idempotencyKey: 'match-1::turn-9::1732382400000',
  matchId: 'match-1',
  outcome: 'match_ended' as const,
  participantId: 'participant-1',
  reason: 'timeout' as const,
  resolvedAt: '2026-03-24T20:00:00.000Z',
  wasDuplicate: false,
  winnerParticipantId: 'participant-2'
};

describe('TurnSubmissionPanel', () => {
  beforeEach(() => {
    vi.spyOn(matchTurnStateService, 'getMatchTurnState').mockResolvedValue(defaultTurnState);
    vi.spyOn(matchTurnStateService, 'searchMatchPlayers').mockResolvedValue([]);
    vi.spyOn(timeoutApiService, 'resolveMatchTimeout').mockResolvedValue(timeoutEndedResult);
    vi.spyOn(timeoutApiService, 'getMatchTimeoutResult').mockResolvedValue(timeoutEndedResult);
    vi.spyOn(profileApiClient, 'getProfileSummary').mockResolvedValue({
      autoRefreshEnabled: false,
      eloRating: 1412,
      kind: 'summary',
      losses: 9,
      playerType: 'registered_user',
      recentGames: [],
      snapshotCapturedAt: '2026-03-24T20:00:02.000Z',
      wins: 11
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders idle guidance and the synced turn summary before a result exists', async () => {
    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
        transientAlertDismissMs={20}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /select a suggested teammate card/i
      );
    });
    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-current-turn')).not.toHaveTextContent(
        /the active player/i
      );
    }, {
      timeout: 3000
    });
    expect(screen.getByTestId('turn-submission-current-turn')).toHaveTextContent(
      /your turn|waiting for home submitter/i
    );
    expect(screen.getByTestId('turn-submission-starting-player')).toHaveTextContent(
      /connor mcdavid/i
    );
    expect(screen.getByTestId('turn-submission-current-player')).toHaveTextContent(
      /connor mcdavid/i
    );
  });

  it('shows a timeout-end modal with rematch and leave-home controls after match-ending timeout resolution', async () => {
    const rematchSpy = vi.fn().mockResolvedValue(undefined);
    const leaveSpy = vi.fn();
    vi.mocked(profileApiClient.getProfileSummary)
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1412,
        kind: 'summary',
        losses: 9,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-24T19:59:59.000Z',
        wins: 11
      })
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1427,
        kind: 'summary',
        losses: 9,
        playerType: 'registered_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-24T20:00:03.000Z',
        wins: 12
      });
    vi.spyOn(matchTurnStateService, 'getMatchTurnState').mockResolvedValue({
      ...defaultTurnState,
      remainingMs: 0,
      turnId: 'turn-9'
    });

    render(
      <TurnSubmissionPanel
        enableTimeoutEndgameFeedback
        lobbyIdForRematchAndChat="match-1"
        matchId="match-1"
        onLeaveAfterMatchEnd={leaveSpy}
        onRequestRematch={rematchSpy}
        profileSessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        sessionContext={registeredSession}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('turn-timeout-modal')).toBeInTheDocument();
    });
    expect(screen.getByTestId('turn-timeout-modal-outcome')).toHaveTextContent(/defeat/i);
    expect(screen.getByTestId('turn-timeout-modal')).toHaveClass('turn-timeout-modal--loss');
    expect(screen.getByTestId('turn-timeout-modal-old-elo')).toHaveTextContent('1412');
    await waitFor(() => {
      expect(screen.getByTestId('turn-timeout-modal-new-elo')).toHaveTextContent('1427');
    });
    expect(screen.getByTestId('turn-timeout-modal-new-record')).toHaveTextContent('12-9');
    expect(screen.getByTestId('lobby-chat-panel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /request rematch/i }));
    await waitFor(() => {
      expect(rematchSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /leave to home/i }));
    expect(leaveSpy).toHaveBeenCalledTimes(1);
  });

  it('shows old/new ELO on the timeout modal for guests when guest ratings are available', async () => {
    vi.mocked(profileApiClient.getProfileSummary)
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1000,
        kind: 'summary',
        losses: 4,
        playerType: 'guest_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-24T19:59:59.000Z',
        wins: 6
      })
      .mockResolvedValueOnce({
        autoRefreshEnabled: false,
        eloRating: 1016,
        kind: 'summary',
        losses: 4,
        playerType: 'guest_user',
        recentGames: [],
        snapshotCapturedAt: '2026-03-24T20:00:03.000Z',
        wins: 7
      });
    vi.spyOn(matchTurnStateService, 'getMatchTurnState').mockResolvedValue({
      ...defaultTurnState,
      remainingMs: 0,
      turnId: 'turn-9'
    });

    render(
      <TurnSubmissionPanel
        enableTimeoutEndgameFeedback
        matchId="match-1"
        sessionContext={guestSession}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('turn-timeout-modal')).toBeInTheDocument();
    });
    expect(profileApiClient.getProfileSummary).toHaveBeenCalledWith({
      guestSessionId: 'guest-1',
      playerType: 'guest_user'
    });
    expect(screen.getByTestId('turn-timeout-modal-old-elo')).toHaveTextContent('1000');
    await waitFor(() => {
      expect(screen.getByTestId('turn-timeout-modal-new-elo')).toHaveTextContent('1016');
    });
    expect(screen.getByTestId('turn-timeout-modal-new-record')).toHaveTextContent('7-4');
  });

  it('shows a scrollable suggestion list and submits immediately when the player card is clicked', async () => {
    vi.spyOn(matchTurnStateService, 'searchMatchPlayers').mockResolvedValueOnce([
      {
        canonicalPlayerId: '8475786',
        displayName: 'Zach Hyman',
        position: 'LW',
        seasonLabel: '2025-2026',
        teamDisplayName: 'Edmonton Oilers'
      }
    ]);
    const submitSpy = vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      canonicalPlayerId: '8475786',
      kind: 'accepted',
      nextParticipantId: 'participant-2',
      stateChanged: true,
      submissionId: 'submission-search-click',
      turnAdvanced: true,
      validationStatus: 'accepted'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player full name/i), {
      target: {
        value: 'zac hym'
      }
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-suggestions')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('option', { name: /zach hyman/i }));

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/accepted/i);
    });
    expect(submitSpy).toHaveBeenCalledWith(
      'match-1',
      expect.objectContaining({
        submittedCanonicalPlayerId: '8475786',
        submittedPlayerText: 'Zach Hyman'
      }),
      registeredSession
    );
  });

  it('waits for at least three typed characters before requesting player suggestions', async () => {
    vi.useFakeTimers();
    try {
      const searchSpy = vi.mocked(matchTurnStateService.searchMatchPlayers);
      render(
        <TurnSubmissionPanel
          matchId="match-1"
          sessionContext={registeredSession}
        />
      );

      fireEvent.change(screen.getByLabelText(/player full name/i), {
        target: {
          value: 'za'
        }
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(250);
      });
      expect(searchSpy).not.toHaveBeenCalled();

      fireEvent.change(screen.getByLabelText(/player full name/i), {
        target: {
          value: 'zac'
        }
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(250);
      });
      expect(searchSpy).toHaveBeenCalledTimes(1);
      expect(searchSpy).toHaveBeenCalledWith('match-1', 'zac', registeredSession);
    } finally {
      vi.useRealTimers();
    }
  });

  it('submits and renders accepted status', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      canonicalPlayerId: '8477934',
      kind: 'accepted',
      nextParticipantId: 'participant-2',
      stateChanged: true,
      submissionId: 'submission-1',
      turnAdvanced: true,
      validationStatus: 'accepted'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/accepted/i);
    });
  });

  it('bumps the chain refresh token after an accepted submission so gameplay chain rows update', async () => {
    vi.spyOn(matchTurnStateService, 'getMatchTurnState')
      .mockResolvedValueOnce(defaultTurnState)
      .mockResolvedValueOnce({
        ...defaultTurnState,
        currentParticipantId: 'participant-2',
        currentParticipantLabel: 'Away Opponent',
        isCurrentUsersTurn: false,
        turnId: 'turn-2'
      });
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      canonicalPlayerId: '8477934',
      kind: 'accepted',
      nextParticipantId: 'participant-2',
      stateChanged: true,
      submissionId: 'submission-1',
      turnAdvanced: true,
      validationStatus: 'accepted'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('chain-panel')).toHaveTextContent('match-1:0');
    });

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('chain-panel')).toHaveTextContent(/match-1:[1-9]/);
    });
  });

  it('renders rejected guidance from reason-copy mappings', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      errors: [
        {
          message: 'Invalid input',
          reasonCode: 'invalid_submitted_player_text'
        }
      ],
      kind: 'rejected',
      stateChanged: false,
      submissionId: 'submission-rejected',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Invalid!'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /use 1-60 characters/i
      );
    });
  });

  it('shows invalid connection warnings as transient popups for 3 seconds', async () => {
    vi.useFakeTimers();
    try {
      vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
        errors: [
          {
            message: 'No teammate overlap found',
            reasonCode: 'no_qualifying_teammate_overlap'
          }
        ],
        kind: 'rejected',
        stateChanged: false,
        submissionId: 'submission-rejected-connection-warning',
        turnAdvanced: false,
        validationStatus: 'rejected'
      });

      render(
        <TurnSubmissionPanel
          matchId="match-1"
          sessionContext={registeredSession}
          transientAlertDismissMs={20}
        />
      );

      fireEvent.change(screen.getByLabelText(/player name/i), {
        target: {
          value: 'Invalid!'
        }
      });
      fireEvent.keyDown(screen.getByLabelText(/player name/i), {
        key: 'Enter'
      });

      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByTestId('turn-warning-transient-alert')).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
      });

      expect(screen.queryByTestId('turn-warning-transient-alert')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to the backend error message when reason copy does not exist', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      errors: [
        {
          message: 'Backend provided fallback message',
          reasonCode: 'unknown_reason_code'
        }
      ],
      kind: 'rejected',
      stateChanged: false,
      submissionId: 'submission-rejected-unknown-reason',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Invalid!'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /backend provided fallback message/i
      );
    });
  });

  it('falls back to generic rejected status copy when no error entries are provided', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      errors: [],
      kind: 'rejected',
      stateChanged: false,
      submissionId: 'submission-rejected-empty-errors',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Invalid!'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/submission rejected/i);
    });
  });

  it('renders prior occurrence details when duplicate metadata is provided', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      errors: [
        {
          message: 'That player is already in the chain.',
          priorChainEntryId: 'chain-entry-2',
          priorOrderIndex: 2,
          reasonCode: 'duplicate_player_in_chain'
        }
      ],
      kind: 'rejected',
      stateChanged: false,
      submissionId: 'submission-rejected-duplicate',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Wayne Gretzky'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-prior-occurrence')).toHaveTextContent(
        /chain-entry-2 \(position 3\)/i
      );
    });
  });

  it('renders prior occurrence details when only one prior-location field is provided', async () => {
    const submitSpy = vi.spyOn(turnSubmissionService, 'submitTurnSubmission')
      .mockResolvedValueOnce({
        errors: [
          {
            message: 'Already used.',
            priorChainEntryId: 'chain-entry-9',
            reasonCode: 'duplicate_player_in_chain'
          }
        ],
        kind: 'rejected',
        stateChanged: false,
        submissionId: 'submission-rejected-entry-only',
        turnAdvanced: false,
        validationStatus: 'rejected'
      })
      .mockResolvedValueOnce({
        errors: [
          {
            message: 'Already used.',
            priorOrderIndex: 1,
            reasonCode: 'duplicate_player_in_chain'
          }
        ],
        kind: 'rejected',
        stateChanged: false,
        submissionId: 'submission-rejected-order-only',
        turnAdvanced: false,
        validationStatus: 'rejected'
      });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Wayne Gretzky'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-prior-occurrence')).toHaveTextContent(
        /previously used at chain-entry-9\./i
      );
    });

    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-prior-occurrence')).toHaveTextContent(
        /previously used at position 2\./i
      );
    });
    expect(submitSpy).toHaveBeenCalledTimes(2);
  });

  it('does not crash when a rejected result omits the errors array entirely', async () => {
    const rejectedWithoutErrors = {
      kind: 'rejected',
      stateChanged: false,
      submissionId: 'submission-rejected-no-errors-array',
      turnAdvanced: false,
      validationStatus: 'rejected'
    } as unknown as turnSubmissionService.TurnSubmissionResult;
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce(
      rejectedWithoutErrors
    );

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Invalid!'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/submission rejected/i);
    });
  });

  it('renders unavailable status and keeps no ambiguity controls', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      kind: 'validation_unavailable',
      retryContext: {
        reasonCode: 'nhl_validation_temporarily_unavailable',
        retryMode: 'auto_retry_then_manual',
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: 'submission-unavailable',
      turnAdvanced: false,
      validationStatus: 'validation_unavailable'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/temporarily unavailable/i);
    });
    expect(screen.queryByTestId('turn-submission-ambiguity')).not.toBeInTheDocument();
  });

  it('falls back to generic rejected status copy when validationStatus is unknown', async () => {
    const acceptedWithUnknownStatus = {
      canonicalPlayerId: '8477934',
      kind: 'accepted',
      nextParticipantId: 'participant-2',
      stateChanged: true,
      submissionId: 'submission-unknown-status',
      turnAdvanced: true,
      validationStatus: 'unexpected_status'
    } as unknown as turnSubmissionService.TurnSubmissionResult;
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce(
      acceptedWithUnknownStatus
    );

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/submission rejected/i);
    });
  });

  it('renders ambiguity options and resolves a selected candidate', async () => {
    const onResult = vi.fn();
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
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
      kind: 'ambiguous',
      stateChanged: false,
      submissionId: 'submission-ambiguous',
      turnAdvanced: false,
      validationStatus: 'ambiguous'
    });
    vi.spyOn(turnSubmissionService, 'resolveTurnSubmissionAmbiguity').mockResolvedValueOnce({
      canonicalPlayerId: 'candidate-1',
      kind: 'accepted',
      nextParticipantId: 'participant-2',
      stateChanged: true,
      submissionId: 'submission-ambiguous',
      turnAdvanced: true,
      validationStatus: 'accepted'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        onResult={onResult}
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'John Smith'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-ambiguity')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /john smith/i }));

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/accepted/i);
    });
    expect(onResult).toHaveBeenCalledTimes(2);
  });

  it('suppresses unknown ambiguity metadata and falls back to candidate id context', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
      disambiguation: {
        candidates: [
          {
            birthYear: 1998,
            candidateId: '8471234',
            displayName: 'Elias Pettersson',
            position: 'unknown',
            seasonLabel: 'unknown',
            teamDisplayName: 'unknown'
          }
        ],
        expiresAt: '2026-03-15T18:01:00.000Z'
      },
      kind: 'ambiguous',
      stateChanged: false,
      submissionId: 'submission-ambiguous-unknown-meta',
      turnAdvanced: false,
      validationStatus: 'ambiguous'
    });

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Elias Pettersson'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-ambiguity')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /elias pettersson/i })).toHaveTextContent('#8471234');
    expect(screen.queryByText(/^unknown$/i)).not.toBeInTheDocument();
  });

  it('resyncs turnId from stale-turn rejections before the next submit', async () => {
    const submitSpy = vi.spyOn(turnSubmissionService, 'submitTurnSubmission')
      .mockResolvedValueOnce({
        errors: [
          {
            message: 'The submission turn is no longer current for this match.',
            reasonCode: 'stale_match_turn'
          }
        ],
        expectedTurnId: 'turn-2',
        kind: 'rejected',
        stateChanged: false,
        submissionId: 'submission-stale-turn',
        turnAdvanced: false,
        validationStatus: 'rejected'
      })
      .mockResolvedValueOnce({
        canonicalPlayerId: '8477934',
        kind: 'accepted',
        nextParticipantId: 'participant-2',
        stateChanged: true,
        submissionId: 'submission-stale-turn-retry',
        turnAdvanced: true,
        validationStatus: 'accepted'
      });

    render(
      <TurnSubmissionPanel
        initialTurnId="turn-1"
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /no longer current/i
      );
    });

    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(/accepted/i);
    });
    expect(submitSpy).toHaveBeenNthCalledWith(
      2,
      'match-1',
      expect.objectContaining({
        turnId: 'turn-2'
      }),
      registeredSession
    );
  });

  it('surfaces submit request errors for both Error and non-Error failures', async () => {
    const submitSpy = vi.spyOn(turnSubmissionService, 'submitTurnSubmission')
      .mockRejectedValueOnce(new Error('Network failure while submitting.'))
      .mockRejectedValueOnce('non-error failure');

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'Leon Draisaitl'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /network failure while submitting/i
      );
    });

    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });
    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /turn submission failed unexpectedly\. please retry\./i
      );
    });
    expect(submitSpy).toHaveBeenCalledTimes(2);
  });

  it('surfaces ambiguity-resolution request errors with fallback messaging', async () => {
    vi.spyOn(turnSubmissionService, 'submitTurnSubmission').mockResolvedValueOnce({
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
      kind: 'ambiguous',
      stateChanged: false,
      submissionId: 'submission-ambiguous',
      turnAdvanced: false,
      validationStatus: 'ambiguous'
    });
    vi.spyOn(turnSubmissionService, 'resolveTurnSubmissionAmbiguity').mockRejectedValueOnce(
      'resolve failed'
    );

    render(
      <TurnSubmissionPanel
        matchId="match-1"
        sessionContext={registeredSession}
      />
    );

    fireEvent.change(screen.getByLabelText(/player name/i), {
      target: {
        value: 'John Smith'
      }
    });
    fireEvent.keyDown(screen.getByLabelText(/player name/i), {
      key: 'Enter'
    });

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-ambiguity')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /john smith/i }));

    await waitFor(() => {
      expect(screen.getByTestId('turn-submission-status')).toHaveTextContent(
        /ambiguity resolution failed unexpectedly\. please retry\./i
      );
    });
  });
});
