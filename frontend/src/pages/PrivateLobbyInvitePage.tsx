/* Purpose: Resolve shareable private-lobby invite links into a join flow for guest and registered players. */
import React, { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { LobbyChatPanel } from '../components/lobby-chat/LobbyChatPanel/LobbyChatPanel';
import { PRIVATE_LOBBY_FRONTEND_CONFIG } from '../config/privateLobbyConfig';
import { PrivateLobbyParticipants } from '../components/PrivateLobbyParticipants/PrivateLobbyParticipants';
import { PrivateLobbyStatusBanner } from '../components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner';
import {
  closePrivateLobby as closePrivateLobbyRequest,
  getPrivateLobbyState as getPrivateLobbyStateRequest,
  joinPrivateLobby as joinPrivateLobbyRequest,
  leavePrivateLobby as leavePrivateLobbyRequest
} from '../services/privateLobbyService';
import type { ProfileSessionContext } from '../services/profileApiClient';
import type {
  PrivateLobbyBannerKind,
  PrivateLobbyJoinPayload,
  PrivateLobbyParticipant
} from '../types/lobby';

export interface PrivateLobbyInvitePageProps {
  closeLobby?: typeof closePrivateLobbyRequest;
  inviteCode: string;
  leaveLobby?: typeof leavePrivateLobbyRequest;
  joinLobby?: typeof joinPrivateLobbyRequest;
  loadLobbyState?: typeof getPrivateLobbyStateRequest;
  sessionContext?: ProfileSessionContext | null;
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
  joinLobby = joinPrivateLobbyRequest,
  leaveLobby = leavePrivateLobbyRequest,
  loadLobbyState = getPrivateLobbyStateRequest,
  sessionContext = null,
  stateRefreshIntervalMilliseconds = PRIVATE_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds
}: PrivateLobbyInvitePageProps) {
  const [banner, setBanner] = useState<InviteBannerState>({
    kind: 'idle',
    message: 'Use this invite to join a private lobby.'
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [joinedLobby, setJoinedLobby] = useState<PrivateLobbyJoinPayload | null>(null);
  const autoJoinedSessionKeyRef = useRef<string | null>(null);
  const sessionKey = sessionKeyForContext(sessionContext);
  const isHostView =
    Boolean(joinedLobby) && joinedLobby?.participantId === joinedLobby?.hostParticipantId;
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
        kind: 'needs_auth',
        message:
          'Start a guest session in Private Lobby mode or sign in to use this invite link.'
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
    if (!joinedLobby || !sessionContext) {
      return;
    }

    let cancelled = false;
    const participantId = joinedLobby.participantId;
    const lobbyId = joinedLobby.lobbyId;
    const activeSessionContext = sessionContext;

    async function refreshLobbyState() {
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

          return {
            ...currentLobby,
            participants: result.lobby.participants,
            settings: result.lobby.settings,
            status: result.lobby.status,
            visibility: result.lobby.visibility
          };
        });
      });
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
          <section className="private-lobby-card">
            <h2>Lobby Details</h2>
            <p>Lobby ID: {joinedLobby.lobbyId}</p>
            <p>Status: {joinedLobby.status}</p>
            <p>Maximum Players: {joinedLobby.settings.maxPlayers}</p>
            <p>Turn Timer: {joinedLobby.settings.turnTimerSeconds} seconds</p>
            <p>Match Timer: {joinedLobby.settings.matchTimerMinutes} minutes</p>
            <p>
              Rule Variants:{' '}
              {joinedLobby.settings.ruleVariants.length > 0
                ? joinedLobby.settings.ruleVariants.join(', ')
                : 'Default rules'}
            </p>
          </section>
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
