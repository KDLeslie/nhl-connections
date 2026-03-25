/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Render the UC-18 public matchmaking flow, including retry, leave, and state refresh flows. */
import React, { startTransition, useEffect, useState } from 'react';
import { LobbyChatPanel } from '../lobby-chat/LobbyChatPanel/LobbyChatPanel';
import {
  defaultPublicLobbyPreferences,
  publicLobbyOptionLabels,
  PUBLIC_LOBBY_FRONTEND_CONFIG
} from '../../config/publicLobbyConfig';
import {
  createPublicLobby as createPublicLobbyRequest,
  getPublicLobbyState as getPublicLobbyStateRequest,
  joinPublicLobby as joinPublicLobbyRequest,
  leavePublicLobby as leavePublicLobbyRequest
} from '../../services/publicLobbyApi';
import type { ProfileSessionContext } from '../../services/profileApiClient';
import type {
  PublicLobbyAssignment,
  PublicLobbyErrorResult,
  PublicLobbyJoinResult,
  PublicLobbyMatchmakingPreferences,
  PublicLobbyNoLobbyOption
} from '../../types/publicLobby';

export interface JoinPublicLobbyProps {
  createLobby?: typeof createPublicLobbyRequest;
  createIdempotencyKey?: () => string;
  getLobbyState?: typeof getPublicLobbyStateRequest;
  joinLobby?: typeof joinPublicLobbyRequest;
  leaveLobby?: typeof leavePublicLobbyRequest;
  onJoinMatch?: (assignment: PublicLobbyAssignment) => void | Promise<void>;
  onContinueAsGuest?: () => void;
  onCreatePublicLobby?: () => void;
  onOpenRankedQueue?: () => void;
  onReturnToMainMenu?: () => void;
  sessionContext?: ProfileSessionContext | null;
}

type JoinPublicLobbyStateKind = 'assigned' | 'error' | 'idle' | 'late_join_denied' | 'no_lobby' | 'retrying';
type PreferredLobbySize = 'default' | 2 | 3 | 4;

function describeAssignment(assignment: PublicLobbyAssignment) {
  const remainingPlayers = Math.max(
    0,
    assignment.stateSnapshot.settings.maxPlayers - assignment.stateSnapshot.participants.length
  );

  if (remainingPlayers === 0) {
    return `Joined lobby ${assignment.lobbyId}. The lobby is full and ready to start.`;
  }

  return `Joined lobby ${assignment.lobbyId}. Waiting for ${remainingPlayers} more player${remainingPlayers === 1 ? '' : 's'}.`;
}

function createPreferencesWithSelectedLobbySize(
  preferredLobbySize: PreferredLobbySize
): PublicLobbyMatchmakingPreferences {
  if (preferredLobbySize === 'default') {
    return defaultPublicLobbyPreferences;
  }

  return {
    ...defaultPublicLobbyPreferences,
    settings: {
      ...defaultPublicLobbyPreferences.settings,
      maxPlayers: preferredLobbySize
    }
  };
}

/**
 * Render the join-public-lobby control surface for both guest and registered players.
 */
export function JoinPublicLobby({
  createLobby = createPublicLobbyRequest,
  createIdempotencyKey = () => `public-lobby-${Date.now()}`,
  getLobbyState = getPublicLobbyStateRequest,
  joinLobby = joinPublicLobbyRequest,
  leaveLobby = leavePublicLobbyRequest,
  onJoinMatch,
  onContinueAsGuest,
  onCreatePublicLobby,
  onOpenRankedQueue,
  onReturnToMainMenu,
  sessionContext = null
}: JoinPublicLobbyProps) {
  const [assignment, setAssignment] = useState<PublicLobbyAssignment | null>(null);
  const [errorResult, setErrorResult] = useState<PublicLobbyErrorResult | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState(
    'Start a guest session or log in before joining public matchmaking.'
  );
  const [isJoining, setIsJoining] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [pendingCreateConfirmation, setPendingCreateConfirmation] = useState(false);
  const [preferredLobbySize, setPreferredLobbySize] = useState<PreferredLobbySize>('default');
  const [stateKind, setStateKind] = useState<JoinPublicLobbyStateKind>('idle');
  const [visibleOptions, setVisibleOptions] = useState<PublicLobbyNoLobbyOption[]>([]);
  const assignedLobbyId = assignment?.lobbyId ?? null;
  const assignedParticipantId = assignment?.participantId ?? null;

  useEffect(() => {
    if (sessionContext) {
      setFeedbackMessage('Ready to search for a compatible public lobby.');
      return;
    }

    setAssignment(null);
    setErrorResult(null);
    setFeedbackMessage('Start a guest session or log in before joining public matchmaking.');
    setPendingCreateConfirmation(false);
    setStateKind('idle');
    setVisibleOptions([]);
  }, [sessionContext]);

  useEffect(() => {
    if (!assignment) {
      return;
    }

    setFeedbackMessage(describeAssignment(assignment));
  }, [assignment]);

  useEffect(() => {
    if (!assignedLobbyId || !assignedParticipantId || !sessionContext) {
      return;
    }

    const lobbyId = assignedLobbyId!;
    const participantId = assignedParticipantId!;
    let isCancelled = false;

    async function refreshLobbyState() {
      try {
        const latestStateSnapshot = await getLobbyState({
          lobbyId,
          participantId,
          sessionContext
        });

        if (!latestStateSnapshot || isCancelled) {
          return;
        }

        startTransition(() => {
          setAssignment((currentAssignment) => {
            if (
              !currentAssignment ||
              currentAssignment.lobbyId !== assignedLobbyId ||
              currentAssignment.participantId !== assignedParticipantId ||
              currentAssignment.stateSnapshot.stateVersion === latestStateSnapshot.stateVersion
            ) {
              return currentAssignment;
            }

            return {
              ...currentAssignment,
              stateSnapshot: latestStateSnapshot
            };
          });
        });
      } catch {
        return;
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshLobbyState();
    }, PUBLIC_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [assignedLobbyId, assignedParticipantId, getLobbyState, sessionContext]);

  useEffect(() => {
    if (!assignedLobbyId || !assignedParticipantId || !sessionContext) {
      return;
    }

    const lobbyId = assignedLobbyId!;
    const participantId = assignedParticipantId!;

    function handlePageHide() {
      void leaveLobby({
        keepalive: true,
        lobbyId,
        participantId,
        sessionContext
      });
    }

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [assignedLobbyId, assignedParticipantId, leaveLobby, sessionContext]);

  function applyJoinResult(result: PublicLobbyJoinResult) {
    setAssignment(null);
    setErrorResult(null);
    setPendingCreateConfirmation(false);
    setVisibleOptions([]);

    if (result.kind === 'assigned') {
      setAssignment(result.assignment);
      setFeedbackMessage(describeAssignment(result.assignment));
      setStateKind('assigned');
      return;
    }

    if (result.kind === 'no_lobby') {
      setFeedbackMessage(result.message);
      setStateKind('no_lobby');
      setVisibleOptions(result.options);
      return;
    }

    if (result.kind === 'retrying') {
      setFeedbackMessage(result.message);
      setStateKind('retrying');
      return;
    }

    if (result.kind === 'late_join_denied') {
      setFeedbackMessage(result.message);
      setStateKind('late_join_denied');
      return;
    }

    setErrorResult(result);
    setFeedbackMessage(result.message);
    setStateKind('error');
  }

  async function executeJoin() {
    setIsJoining(true);

    try {
      const result = await joinLobby({
        idempotencyKey: createIdempotencyKey(),
        preferences: createPreferencesWithSelectedLobbySize(preferredLobbySize),
        sessionContext
      });

      startTransition(() => {
        applyJoinResult(result);
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleOptionSelection(option: PublicLobbyNoLobbyOption) {
    if (option === 'continue_search') {
      await executeJoin();
      return;
    }

    if (option === 'create_new_lobby') {
      setPendingCreateConfirmation(true);
      setFeedbackMessage('Creating a new public lobby requires explicit confirmation.');
      return;
    }

    onReturnToMainMenu?.();
    setAssignment(null);
    setErrorResult(null);
    setPendingCreateConfirmation(false);
    setStateKind('idle');
    setVisibleOptions([]);
    setFeedbackMessage('Returned to the main menu.');
  }

  async function confirmCreatePublicLobby() {
    setIsJoining(true);

    try {
      const result = await createLobby({
        idempotencyKey: createIdempotencyKey(),
        preferences: createPreferencesWithSelectedLobbySize(preferredLobbySize),
        sessionContext
      });

      startTransition(() => {
        applyJoinResult(result);
        if (result.kind === 'assigned') {
          onCreatePublicLobby?.();
        }
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function leaveAssignedLobby(assignedLobby: PublicLobbyAssignment) {
    setIsLeaving(true);

    try {
      const result = await leaveLobby({
        lobbyId: assignedLobby.lobbyId,
        participantId: assignedLobby.participantId,
        sessionContext
      });

      startTransition(() => {
        if (result.kind === 'success') {
          setAssignment(null);
          setErrorResult(null);
          setPendingCreateConfirmation(false);
          setStateKind('idle');
          setVisibleOptions([]);
          setFeedbackMessage(`Left lobby ${assignedLobby.lobbyId}.`);
          return;
        }

        setErrorResult(result);
        setFeedbackMessage(result.message);
        setStateKind('error');
      });
    } finally {
      setIsLeaving(false);
    }
  }

  const showRetryButton =
    !assignment &&
    (
      stateKind === 'retrying' ||
      stateKind === 'late_join_denied' ||
      (stateKind === 'error' && Boolean(errorResult?.retryable))
    );
  const canJoinMatch = assignment
    ? assignment.stateSnapshot.participants.length >= assignment.stateSnapshot.settings.maxPlayers
    : false;

  return (
    <section className="join-public-lobby">
      <header className="public-lobby-card">
        <p className="eyebrow">Quick Match</p>
        <h1>Join Public Lobby</h1>
        <p>
          Match into a compatible public lobby without invites. Guest and registered players can
          use the same quick-play lane.
        </p>
      </header>

      <div className="public-lobby-card">
        <p role="status">{feedbackMessage}</p>
        {errorResult ? <p role="alert">{errorResult.message}</p> : null}
        <label htmlFor="public-lobby-size-select">
          Preferred lobby size
        </label>
        <select
          disabled={isJoining || isLeaving || Boolean(assignment)}
          id="public-lobby-size-select"
          onChange={(event) => {
            const selectedValue = event.target.value;
            setPreferredLobbySize(
              selectedValue === 'default'
                ? 'default'
                : Number(selectedValue) as 2 | 3 | 4
            );
          }}
          value={preferredLobbySize}
        >
          <option value="default">
            Default (2 players)
          </option>
          <option value="2">
            2 players
          </option>
          <option value="3">
            3 players
          </option>
          <option value="4">
            4 players
          </option>
        </select>

        <div className="public-lobby-action-row">
          <button
            disabled={!sessionContext || isJoining || isLeaving || Boolean(assignment)}
            onClick={() => {
              void executeJoin();
            }}
            type="button"
          >
            {isJoining ? 'Joining Lobby' : PUBLIC_LOBBY_FRONTEND_CONFIG.joinButtonLabel}
          </button>

          {assignment ? (
            <button
              disabled={isLeaving}
              onClick={() => {
                void leaveAssignedLobby(assignment);
              }}
              type="button"
            >
              {isLeaving ? 'Leaving Lobby' : PUBLIC_LOBBY_FRONTEND_CONFIG.leaveButtonLabel}
            </button>
          ) : null}

          {assignment && canJoinMatch ? (
            <button
              disabled={isJoining || isLeaving}
              onClick={() => {
                void onJoinMatch?.(assignment);
              }}
              type="button"
            >
              Join Active Match
            </button>
          ) : null}

          {showRetryButton ? (
            <button
              onClick={() => {
                void executeJoin();
              }}
              type="button"
            >
              {PUBLIC_LOBBY_FRONTEND_CONFIG.retryButtonLabel}
            </button>
          ) : null}

          {errorResult?.continuationHint === 'continue_as_guest' ? (
            <button
              onClick={() => {
                onContinueAsGuest?.();
              }}
              type="button"
            >
              Continue as Guest
            </button>
          ) : null}
        </div>

        {onOpenRankedQueue ? (
          <div className="public-lobby-action-row">
            <button
              disabled={Boolean(assignment) || isJoining || isLeaving}
              onClick={onOpenRankedQueue}
              type="button"
            >
              Play Ranked (ELO Matchmaking)
            </button>
          </div>
        ) : null}

        {visibleOptions.length > 0 ? (
          <div className="public-lobby-options">
            {visibleOptions.map((option) => (
              <button
                key={option}
                onClick={() => {
                  void handleOptionSelection(option);
                }}
                type="button"
              >
                {publicLobbyOptionLabels[option]}
              </button>
            ))}
          </div>
        ) : null}

        {pendingCreateConfirmation ? (
          <div className="public-lobby-confirmation">
            <p>Confirm that you want to leave matchmaking and create a new public lobby.</p>
            <button
              disabled={isJoining}
              onClick={() => {
                void confirmCreatePublicLobby();
              }}
              type="button"
            >
              Confirm Create Public Lobby
            </button>
          </div>
        ) : null}

        {assignment ? (
          <>
            <div className="public-lobby-snapshot" data-testid="public-lobby-assignment">
              <h2>Lobby Snapshot</h2>
              <p>
                Lobby ID: <strong>{assignment.lobbyId}</strong>
              </p>
              <p>
                Participants: {assignment.stateSnapshot.participants.length}/
                {assignment.stateSnapshot.settings.maxPlayers}
              </p>
              <ul>
                {assignment.stateSnapshot.participants.map((participant) => (
                  <li key={participant.participantId}>
                    {participant.displayName} {participant.ready ? '(Ready)' : '(Waiting)'}
                  </li>
                ))}
              </ul>
            </div>
            <LobbyChatPanel
              lobbyId={assignment.lobbyId}
              sessionContext={sessionContext}
            />
          </>
        ) : null}
      </div>
    </section>
  );
}
