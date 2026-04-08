/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Resolve shareable private-lobby invite links into a join flow for guest and registered players. */
import React, { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { LobbyChatPanel } from '../components/lobby-chat/LobbyChatPanel/LobbyChatPanel';
import { PrivateLobbyPowerupLoadoutPanel } from '../components/PrivateLobbyPowerupLoadoutPanel/PrivateLobbyPowerupLoadoutPanel';
import { PRIVATE_LOBBY_FRONTEND_CONFIG } from '../config/privateLobbyConfig';
import { PrivateLobbyParticipants } from '../components/PrivateLobbyParticipants/PrivateLobbyParticipants';
import { PrivateLobbyStatusBanner } from '../components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner';
import {
  closePrivateLobby as closePrivateLobbyRequest,
  getPrivateLobbyPowerupLoadout as getPrivateLobbyPowerupLoadoutRequest,
  getPrivateLobbyState as getPrivateLobbyStateRequest,
  joinPrivateLobby as joinPrivateLobbyRequest,
  leavePrivateLobby as leavePrivateLobbyRequest,
  savePrivateLobbyPowerupLoadout as savePrivateLobbyPowerupLoadoutRequest,
  startPrivateLobbyMatch as startPrivateLobbyMatchRequest
} from '../services/privateLobbyService';
import type { ProfileSessionContext } from '../services/profileApiClient';
import type {
  PrivateLobbyBannerKind,
  PrivateLobbyJoinPayload,
  PrivateLobbyLoadoutState,
  PrivateLobbyParticipant,
  PrivateLobbyPowerupId
} from '../types/lobby';

export interface PrivateLobbyInvitePageProps {
  closeLobby?: typeof closePrivateLobbyRequest;
  inviteCode: string;
  isJoiningMatch?: boolean;
  joinMatchMessage?: string | null;
  leaveLobby?: typeof leavePrivateLobbyRequest;
  joinLobby?: typeof joinPrivateLobbyRequest;
  loadPowerupLoadout?: typeof getPrivateLobbyPowerupLoadoutRequest;
  loadLobbyState?: typeof getPrivateLobbyStateRequest;
  onJoinMatch?: (inviteCode: string) => void | Promise<void>;
  sessionContext?: ProfileSessionContext | null;
  savePowerupLoadout?: typeof savePrivateLobbyPowerupLoadoutRequest;
  startMatch?: typeof startPrivateLobbyMatchRequest;
  stateRefreshIntervalMilliseconds?: number;
}

interface InviteBannerState {
  kind: PrivateLobbyBannerKind;
  message: string;
  retryAfterSeconds?: number;
}

function sessionKeyForContext(sessionContext: ProfileSessionContext | null | undefined) {
  if (!sessionContext) {
    return null;
  }

  return sessionContext.playerType === 'registered_user'
    ? `registered:${sessionContext.sessionId}`
    : `guest:${sessionContext.guestSessionId}`;
}

function countActiveParticipants(participants: PrivateLobbyParticipant[]) {
  return participants.filter((participant) => participant.removedAt === null).length;
}

function normalizeInviteCode(inviteCode: string) {
  return inviteCode.trim().toUpperCase();
}

function areParticipantsEquivalent(left: PrivateLobbyParticipant[], right: PrivateLobbyParticipant[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    const leftParticipant = left[index];
    const rightParticipant = right[index];
    if (
      leftParticipant.participantId !== rightParticipant.participantId ||
      leftParticipant.playerLabel !== rightParticipant.playerLabel ||
      leftParticipant.role !== rightParticipant.role ||
      leftParticipant.joinedAt !== rightParticipant.joinedAt ||
      leftParticipant.removedAt !== rightParticipant.removedAt
    ) {
      return false;
    }
  }

  return true;
}

function areJoinedLobbiesEquivalent(left: PrivateLobbyJoinPayload, right: PrivateLobbyJoinPayload) {
  return (
    left.lobbyId === right.lobbyId &&
    left.participantId === right.participantId &&
    left.hostParticipantId === right.hostParticipantId &&
    left.matchStartedAt === right.matchStartedAt &&
    left.status === right.status &&
    left.visibility === right.visibility &&
    left.settings.maxPlayers === right.settings.maxPlayers &&
    left.settings.powerupSlotsPerPlayer === right.settings.powerupSlotsPerPlayer &&
    left.settings.turnTimerSeconds === right.settings.turnTimerSeconds &&
    areParticipantsEquivalent(left.participants, right.participants)
  );
}

function describeOpenSlots({
  maxPlayers,
  participantCount
}: {
  maxPlayers: number;
  participantCount: number;
}) {
  const openSlots = Math.max(maxPlayers - participantCount, 0);

  if (openSlots === 0) {
    return 'Lobby is full.';
  }

  if (openSlots === 1) {
    return '1 open slot remaining.';
  }

  return `${openSlots} open slots remaining.`;
}

/**
 * Render the invite-link landing page and join flow for private lobbies.
 */
export function PrivateLobbyInvitePage({
  closeLobby = closePrivateLobbyRequest,
  inviteCode,
  isJoiningMatch = false,
  joinMatchMessage = null,
  joinLobby = joinPrivateLobbyRequest,
  loadPowerupLoadout = getPrivateLobbyPowerupLoadoutRequest,
  leaveLobby = leavePrivateLobbyRequest,
  loadLobbyState = getPrivateLobbyStateRequest,
  onJoinMatch,
  sessionContext = null,
  savePowerupLoadout = savePrivateLobbyPowerupLoadoutRequest,
  startMatch = startPrivateLobbyMatchRequest,
  stateRefreshIntervalMilliseconds = PRIVATE_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds
}: PrivateLobbyInvitePageProps) {
  const [banner, setBanner] = useState<InviteBannerState>({
    kind: 'idle',
    message: 'Use this invite to join a private lobby.'
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isLoadingPowerupLoadout, setIsLoadingPowerupLoadout] = useState(false);
  const [isSavingPowerupLoadout, setIsSavingPowerupLoadout] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [joinedLobby, setJoinedLobby] = useState<PrivateLobbyJoinPayload | null>(null);
  const [powerupLoadout, setPowerupLoadout] = useState<PrivateLobbyLoadoutState | null>(null);
  const [powerupLoadoutErrorMessage, setPowerupLoadoutErrorMessage] = useState<string | null>(null);
  const autoJoinedSessionKeyRef = useRef<string | null>(null);
  const autoJoinStartedMatchKeyRef = useRef<string | null>(null);
  const sessionKey = sessionKeyForContext(sessionContext);
  const isHostView =
    Boolean(joinedLobby) && joinedLobby?.participantId === joinedLobby?.hostParticipantId;
  const hasStartedMatch = Boolean(joinedLobby?.matchStartedAt);
  const canViewLobbyOptions = Boolean(joinedLobby) && (!hasStartedMatch || isHostView);
  const activeParticipantCount = joinedLobby
    ? countActiveParticipants(joinedLobby.participants)
    : 0;
  const openSlotSummary = joinedLobby
    ? describeOpenSlots({
        maxPlayers: joinedLobby.settings.maxPlayers,
        participantCount: activeParticipantCount
      })
    : null;

  useEffect(() => {
    if (joinedLobby) {
      return;
    }

    if (!sessionContext) {
      setBanner({
        kind: 'idle',
        message:
          'Preparing to join. If you are not logged in, a guest session will be started automatically.'
      });
      setErrorMessage(null);
      return;
    }

    if (autoJoinedSessionKeyRef.current === sessionKey) {
      return;
    }

    setBanner({
      kind: 'idle',
      message: 'Invite ready. Joining the private lobby now...'
    });
  }, [joinedLobby, sessionContext, sessionKey]);

  const handleJoinInvite = useCallback(async () => {
    setIsJoining(true);
    setErrorMessage(null);

    try {
      const result = await joinLobby({
        inviteCode,
        sessionContext
      });

      startTransition(() => {
        if (result.kind === 'error') {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          setErrorMessage(result.message);
          return;
        }

        const expectedInviteCode = normalizeInviteCode(inviteCode);
        const resolvedInviteCode = normalizeInviteCode(
          result.lobby.inviteCode ?? inviteCode
        );
        if (resolvedInviteCode !== expectedInviteCode) {
          const mismatchMessage =
            'This invite appears to resolve to a different lobby. Please request and use a fresh invite link.';
          setBanner({
            kind: 'recoverable_error',
            message: mismatchMessage
          });
          setErrorMessage(mismatchMessage);
          return;
        }

        setJoinedLobby(result.lobby);
        setBanner({
          kind: 'connected',
          message: `Joined private lobby ${result.lobby.lobbyId}.`
        });
      });
    } finally {
      setIsJoining(false);
    }
  }, [inviteCode, joinLobby, sessionContext]);

  useEffect(() => {
    if (!sessionKey || joinedLobby || isJoining) {
      return;
    }

    if (autoJoinedSessionKeyRef.current === sessionKey) {
      return;
    }

    autoJoinedSessionKeyRef.current = sessionKey;
    void handleJoinInvite();
  }, [handleJoinInvite, isJoining, joinedLobby, sessionKey]);

  useEffect(() => {
    setPowerupLoadout(null);
    setPowerupLoadoutErrorMessage(null);
  }, [joinedLobby?.lobbyId, sessionKey]);

  useEffect(() => {
    if (!joinedLobby || !joinedLobby.matchStartedAt || !onJoinMatch) {
      return;
    }

    const autoJoinMatchKey = `${joinedLobby.lobbyId}:${joinedLobby.participantId}:${joinedLobby.matchStartedAt}`;
    if (autoJoinStartedMatchKeyRef.current === autoJoinMatchKey) {
      return;
    }

    autoJoinStartedMatchKeyRef.current = autoJoinMatchKey;
    void onJoinMatch(inviteCode);
  }, [inviteCode, joinedLobby, onJoinMatch]);

  useEffect(() => {
    if (joinedLobby?.matchStartedAt) {
      return;
    }

    autoJoinStartedMatchKeyRef.current = null;
  }, [joinedLobby?.lobbyId, joinedLobby?.matchStartedAt, joinedLobby?.participantId]);

  useEffect(() => {
    if (!joinedLobby || !sessionContext) {
      return;
    }

    let cancelled = false;
    const participantId = joinedLobby.participantId;
    const lobbyId = joinedLobby.lobbyId;
    const activeSessionContext = sessionContext;
    let refreshInFlight = false;

    async function refreshLobbyState() {
      if (refreshInFlight) {
        return;
      }

      refreshInFlight = true;
      try {
        const result = await loadLobbyState({
          lobbyId,
          participantId,
          sessionContext: activeSessionContext
        });
        if (cancelled) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            if (result.errorCode === 'LOBBY_EXPIRED' || result.errorCode === 'LOBBY_NOT_FOUND') {
              setBanner({
                kind: 'closed',
                message:
                  'The host closed this private lobby. Ask for a fresh invite if they open a new one.'
              });
              setErrorMessage(null);
              setJoinedLobby(null);
              return;
            }

            setBanner({
              kind: 'recoverable_error',
              message: result.message,
              retryAfterSeconds: result.retryAfterSeconds
            });
            return;
          }

          setJoinedLobby((currentLobby) => {
            if (!currentLobby) {
              return currentLobby;
            }

            if (result.lobby.status === 'expired') {
              return currentLobby;
            }

            const nextLobby: PrivateLobbyJoinPayload = {
              ...currentLobby,
              matchStartedAt: result.lobby.matchStartedAt,
              participants: result.lobby.participants,
              settings: result.lobby.settings,
              status: result.lobby.status,
              visibility: result.lobby.visibility
            };

            return areJoinedLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
          });
        });
      } finally {
        refreshInFlight = false;
      }
    }

    const intervalId = window.setInterval(() => {
      void refreshLobbyState();
    }, stateRefreshIntervalMilliseconds);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [joinedLobby, loadLobbyState, sessionContext, stateRefreshIntervalMilliseconds]);

  async function handleLeaveOrCloseLobby() {
    /* c8 ignore start */
    if (!joinedLobby || !sessionContext || isJoining) {
      return;
    }
    /* c8 ignore stop */
    setIsJoining(true);
    setErrorMessage(null);

    try {
      const result =
        isHostView && sessionContext.playerType === 'registered_user'
          ? await closeLobby({
              lobbyId: joinedLobby.lobbyId,
              sessionId: sessionContext.sessionId
            })
          : await leaveLobby({
              lobbyId: joinedLobby.lobbyId,
              participantId: joinedLobby.participantId,
              sessionContext
            });

      startTransition(() => {
        if (result.kind === 'error') {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          setErrorMessage(result.message);
          return;
        }

        setJoinedLobby(null);
        setBanner({
          kind: isHostView ? 'closed' : 'idle',
          message: isHostView
            ? 'You closed this private lobby. Invite links for it are no longer active.'
            : 'Left the private lobby.'
        });
        setErrorMessage(null);
      });
    } finally {
      setIsJoining(false);
    }
  }

  async function handleStartMatch() {
    /* c8 ignore start */
    if (!joinedLobby || !sessionContext || sessionContext.playerType !== 'registered_user') {
      return;
    }
    /* c8 ignore stop */
    setIsStartingMatch(true);
    setErrorMessage(null);

    try {
      const result = await startMatch({
        lobbyId: joinedLobby.lobbyId,
        sessionId: sessionContext.sessionId
      });

      startTransition(() => {
        if (result.kind === 'error') {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          setErrorMessage(result.message);
          return;
        }

        setJoinedLobby((currentLobby) => {
          if (!currentLobby) {
            return currentLobby;
          }

          const nextLobby: PrivateLobbyJoinPayload = {
            ...currentLobby,
            hostParticipantId: result.lobby.hostParticipantId,
            lobbyId: result.lobby.lobbyId,
            matchStartedAt: result.lobby.matchStartedAt,
            participants: result.lobby.participants,
            settings: result.lobby.settings,
            status:
              result.lobby.status === 'expired' ? currentLobby.status : result.lobby.status,
            visibility: result.lobby.visibility
          };
          return areJoinedLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
        });
        setBanner({
          kind: 'connected',
          message: 'Match started. Sending everyone in the lobby into gameplay.'
        });
      });
    } finally {
      setIsStartingMatch(false);
    }
  }

  async function handleLoadPowerupLoadout() {
    if (!joinedLobby || !sessionContext) {
      return;
    }

    const requestedSessionKey = sessionKeyForContext(sessionContext);
    setIsLoadingPowerupLoadout(true);
    setPowerupLoadoutErrorMessage(null);
    try {
      const result = await loadPowerupLoadout({
        lobbyId: joinedLobby.lobbyId,
        sessionContext
      });
      if (requestedSessionKey !== sessionKeyForContext(sessionContext)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setPowerupLoadoutErrorMessage(result.message);
          return;
        }

        setPowerupLoadout(result.loadout);
      });
    } finally {
      setIsLoadingPowerupLoadout(false);
    }
  }

  async function handleSavePowerupLoadout(selectedPowerupIds: PrivateLobbyPowerupId[]) {
    if (!joinedLobby || !sessionContext) {
      return;
    }

    const requestedSessionKey = sessionKeyForContext(sessionContext);
    setIsSavingPowerupLoadout(true);
    setPowerupLoadoutErrorMessage(null);
    try {
      const result = await savePowerupLoadout({
        lobbyId: joinedLobby.lobbyId,
        selectedPowerupIds,
        sessionContext
      });
      if (requestedSessionKey !== sessionKeyForContext(sessionContext)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setPowerupLoadoutErrorMessage(result.message);
          return;
        }

        setPowerupLoadout(result.loadout);
      });
    } finally {
      setIsSavingPowerupLoadout(false);
    }
  }

  return (
    <section className="private-lobby-page">
      <h1>Private Lobby Invite</h1>
      <p>Open a friend-only lobby using the invite code below.</p>
      <section className="private-lobby-card">
        <h2>Invite Code</h2>
        <p className="private-lobby-code">{inviteCode}</p>
        <PrivateLobbyStatusBanner
          kind={banner.kind}
          message={banner.message}
          retryAfterSeconds={banner.retryAfterSeconds}
        />
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
        {!joinedLobby ? (
          <button
            disabled={!sessionContext || isJoining}
            onClick={() => {
              void handleJoinInvite();
            }}
            type="button"
          >
            {isJoining ? 'Joining Private Lobby' : 'Join Private Lobby'}
          </button>
        ) : (
          <button
            disabled={isJoining}
            onClick={() => {
              void handleLeaveOrCloseLobby();
            }}
            type="button"
          >
            {isJoining
              ? isHostView
                ? 'Stopping Host Lobby'
                : 'Leaving Private Lobby'
              : isHostView
                ? 'Stop Hosting'
                : 'Leave Private Lobby'}
          </button>
        )}
      </section>

      {joinedLobby ? (
        <>
          {isHostView ? (
            <section className="private-lobby-card">
              <button
                disabled={isStartingMatch || Boolean(joinedLobby.matchStartedAt)}
                onClick={() => {
                  void handleStartMatch();
                }}
                type="button"
              >
                {isStartingMatch
                  ? 'Starting Match'
                  : joinedLobby.matchStartedAt
                    ? 'Match Started'
                    : 'Start Match'}
              </button>
            </section>
          ) : null}
          <section className="private-lobby-card">
            {joinMatchMessage ? <p role="status">{joinMatchMessage}</p> : null}
            {!hasStartedMatch ? (
              <p role="status">Waiting for the host to start the match.</p>
            ) : (
              <p role="status">
                Host started the match. Moving lobby participants into gameplay now.
              </p>
            )}
            {isJoiningMatch ? <p role="status">Joining Match</p> : null}
          </section>
          {canViewLobbyOptions ? (
            <>
              <section className="private-lobby-card">
                <h2>Lobby Status</h2>
                <p>
                  {isHostView
                    ? 'You are hosting this private lobby.'
                    : 'You joined as an invited participant.'}
                </p>
                <p>
                  Players in lobby: {activeParticipantCount}/{joinedLobby.settings.maxPlayers}
                </p>
                <p>{openSlotSummary}</p>
              </section>
              <PrivateLobbyPowerupLoadoutPanel
                errorMessage={powerupLoadoutErrorMessage}
                initialSelectionLimit={joinedLobby.settings.powerupSlotsPerPlayer ?? 2}
                isLoading={isLoadingPowerupLoadout}
                isSaving={isSavingPowerupLoadout}
                loadoutState={powerupLoadout}
                onRefresh={handleLoadPowerupLoadout}
                onSave={handleSavePowerupLoadout}
              />
              <section className="private-lobby-card">
                <h2>Lobby Details</h2>
                <p>Lobby ID: {joinedLobby.lobbyId}</p>
                <p>Status: {joinedLobby.status}</p>
                <p>Maximum Players: {joinedLobby.settings.maxPlayers}</p>
                <p>Turn Timer: {joinedLobby.settings.turnTimerSeconds} seconds</p>
                <p>Powerup Slots Per Player: {joinedLobby.settings.powerupSlotsPerPlayer}</p>
              </section>
            </>
          ) : (
            <section className="private-lobby-card">
              <h2>Lobby Options</h2>
              <p>Only the host can view and manage lobby options during an active match.</p>
            </section>
          )}
          <PrivateLobbyParticipants
            hostParticipantId={joinedLobby.hostParticipantId}
            participants={joinedLobby.participants}
          />
          <LobbyChatPanel
            lobbyId={joinedLobby.lobbyId}
            sessionContext={sessionContext}
          />
        </>
      ) : null}
    </section>
  );
}
