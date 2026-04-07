/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Render the UC-18 public matchmaking flow, including retry, leave, and state refresh flows. */
import React, { startTransition, useEffect, useRef, useState } from 'react';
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
import { PrematchPowerupLoadoutPage } from '../../pages/PrematchPowerupLoadoutPage';
import type { MatchSessionContext } from '../../services/connectionValidationApi';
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
type PreferredLobbySize = 'default' | number;

function describeAssignment(assignment: PublicLobbyAssignment) {
  if (assignment.stateSnapshot.lobbyStatus === 'in_progress') {
    return `Joined lobby ${assignment.lobbyId}. Match start is now in progress.`;
  }

  if (typeof assignment.stateSnapshot.autoStartCountdownSecondsRemaining === 'number') {
    return `Joined lobby ${assignment.lobbyId}. Auto-start in ${assignment.stateSnapshot.autoStartCountdownSecondsRemaining} seconds unless another player joins.`;
  }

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

export function reconcileRefreshedAssignment({
  currentAssignment,
  expectedLobbyId,
  expectedParticipantId,
  latestStateSnapshot
}: {
  currentAssignment: PublicLobbyAssignment | null;
  expectedLobbyId: string;
  expectedParticipantId: string;
  latestStateSnapshot: PublicLobbyAssignment['stateSnapshot'];
}): PublicLobbyAssignment | null {
  if (!currentAssignment) {
    return currentAssignment;
  }

  const hasMatchingAssignment =
    currentAssignment.lobbyId === expectedLobbyId &&
    currentAssignment.participantId === expectedParticipantId;

  if (!hasMatchingAssignment) {
    return currentAssignment;
  }

  const shouldSkipUpdate =
    currentAssignment.stateSnapshot.stateVersion === latestStateSnapshot.stateVersion &&
    currentAssignment.stateSnapshot.lobbyStatus === latestStateSnapshot.lobbyStatus &&
    currentAssignment.stateSnapshot.autoStartCountdownSecondsRemaining ===
      latestStateSnapshot.autoStartCountdownSecondsRemaining;
  if (shouldSkipUpdate) {
    return currentAssignment;
  }

  return {
    ...currentAssignment,
    stateSnapshot: latestStateSnapshot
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
  const autoJoinMatchKeyRef = useRef<string | null>(null);
  const assignedLobbyId = assignment?.lobbyId ?? null;
  const assignedParticipantId = assignment?.participantId ?? null;
  const prematchSessionContext: MatchSessionContext | null =
    sessionContext && assignedParticipantId
      ? sessionContext.playerType === 'registered_user'
        ? {
            participantId: assignedParticipantId,
            playerType: 'registered_user',
            sessionId: sessionContext.sessionId
          }
        : {
            guestSessionId: sessionContext.guestSessionId,
            participantId: assignedParticipantId,
            playerType: 'guest_user'
          }
      : null;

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
      autoJoinMatchKeyRef.current = null;
      return;
    }

    setFeedbackMessage(describeAssignment(assignment));
  }, [assignment]);

  useEffect(() => {
    if (!assignment || !onJoinMatch) {
      return;
    }

    if (assignment.stateSnapshot.lobbyStatus !== 'in_progress') {
      return;
    }

    const autoJoinKey = assignment.assignmentId;
    if (autoJoinMatchKeyRef.current === autoJoinKey) {
      return;
    }

    autoJoinMatchKeyRef.current = autoJoinKey;
    void onJoinMatch(assignment);
  }, [assignment, onJoinMatch]);

  useEffect(() => {
    if (!assignedLobbyId || !assignedParticipantId || !sessionContext) {
      return;
    }

    const lobbyId = assignedLobbyId!;
    const participantId = assignedParticipantId!;
    let isCancelled = false;
    let refreshInFlight = false;

    async function refreshLobbyState() {
      if (refreshInFlight) {
        return;
      }

      refreshInFlight = true;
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
          setAssignment((currentAssignment) =>
            reconcileRefreshedAssignment({
              currentAssignment,
              expectedLobbyId: lobbyId,
              expectedParticipantId: participantId,
              latestStateSnapshot
            })
          );
        });
      } catch {
        return;
      } finally {
        refreshInFlight = false;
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
  const countdownSecondsRemaining = assignment?.stateSnapshot.autoStartCountdownSecondsRemaining ?? null;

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
                : Number(selectedValue)
            );
          }}
          value={preferredLobbySize}
        >
          <option value="default">
            Default (10 players)
          </option>
          <option value="2">
            2 players
          </option>
          <option value="4">
            4 players
          </option>
          <option value="6">
            6 players
          </option>
          <option value="8">
            8 players
          </option>
          <option value="10">
            10 players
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
              {typeof countdownSecondsRemaining === 'number' ? (
                <p>Auto-start in: {countdownSecondsRemaining}s</p>
              ) : null}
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
            {prematchSessionContext &&
            (
              assignment.stateSnapshot.lobbyStatus === 'open' ||
              assignment.stateSnapshot.lobbyStatus === 'filling'
            ) ? (
              <PrematchPowerupLoadoutPage
                allowDuplicateSelections
                matchId={assignment.lobbyId}
                sessionContext={prematchSessionContext}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
