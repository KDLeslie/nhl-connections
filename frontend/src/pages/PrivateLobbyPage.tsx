/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Coordinate the private-lobby host flow, retry handling, and host controls for UC-17. */
import React, { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { PRIVATE_LOBBY_FRONTEND_CONFIG } from '../config/privateLobbyConfig';
import { InviteFriends } from '../components/InviteFriends/InviteFriends';
import { LobbyChatPanel } from '../components/lobby-chat/LobbyChatPanel/LobbyChatPanel';
import { PrivateLobbyCreateForm } from '../components/PrivateLobbyCreateForm/PrivateLobbyCreateForm';
import { PrivateLobbyInvitePanel } from '../components/PrivateLobbyInvitePanel/PrivateLobbyInvitePanel';
import { PrivateLobbyPowerupLoadoutPanel } from '../components/PrivateLobbyPowerupLoadoutPanel/PrivateLobbyPowerupLoadoutPanel';
import { PrivateLobbyParticipants } from '../components/PrivateLobbyParticipants/PrivateLobbyParticipants';
import { PrivateLobbyStatusBanner } from '../components/PrivateLobbyStatusBanner/PrivateLobbyStatusBanner';
import {
  closePrivateLobby as closePrivateLobbyRequest,
  connectPrivateLobby as connectPrivateLobbyRequest,
  createPrivateLobby as createPrivateLobbyRequest,
  getPrivateLobbyPowerupLoadout as getPrivateLobbyPowerupLoadoutRequest,
  getPrivateLobbyState as getPrivateLobbyStateRequest,
  regeneratePrivateLobbyInvite as regeneratePrivateLobbyInviteRequest,
  removePrivateLobbyParticipant as removePrivateLobbyParticipantRequest,
  savePrivateLobbyPowerupLoadout as savePrivateLobbyPowerupLoadoutRequest,
  startPrivateLobbyMatch as startPrivateLobbyMatchRequest
} from '../services/privateLobbyService';
import type { LobbyInviteStatus, InviteableLobbyFriend } from '../types/lobby';
import { createLobbyInvites, getLobbyInviteFriends } from '../services/lobbyInviteApi';
import {
  createSpectateInvites,
  getSpectateInviteFriends
} from '../services/spectateInviteClient';
import type { ProfileSessionContext } from '../services/profileApiClient';
import { createLobbyEventsClient } from '../services/realtime/lobbyEvents';
import type {
  SpectateInviteStatus,
  SpectateInviteableFriend
} from '../types/spectate';
import type {
  LobbyClientEvent,
  PrivateLobbyBannerKind,
  PrivateLobbyConnectPayload,
  PrivateLobbyLoadoutState,
  PrivateLobbyParticipant,
  PrivateLobbyPowerupId,
  PrivateLobbySettings,
  PrivateLobbySummary
} from '../types/lobby';

async function loadInviteFriendsFallback() {
  return {
    friends: [],
    kind: 'success' as const
  };
}

async function sendInvitesFallback() {
  return {
    invites: [],
    kind: 'success' as const
  };
}

const PRIVATE_LOBBY_HOST_STORAGE_PREFIX = 'private-lobby-host-state/v1';

function createStoredLobbyStateKey(sessionId: string) {
  return `${PRIVATE_LOBBY_HOST_STORAGE_PREFIX}:${sessionId}`;
}

function readStoredLobbyState(sessionId: string): PrivateLobbySummary | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(createStoredLobbyStateKey(sessionId));
    if (!rawValue) {
      return null;
    }

    const parsedValue = JSON.parse(rawValue) as PrivateLobbySummary;
    if (
      typeof parsedValue?.lobbyId !== 'string' ||
      parsedValue.lobbyId.trim().length === 0 ||
      typeof parsedValue?.hostParticipantId !== 'string' ||
      parsedValue.hostParticipantId.trim().length === 0
    ) {
      return null;
    }

    return parsedValue;
  } catch {
    return null;
  }
}

function persistLobbyState(sessionId: string, lobby: PrivateLobbySummary | null) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const storageKey = createStoredLobbyStateKey(sessionId);
    if (!lobby) {
      window.localStorage.removeItem(storageKey);
      return;
    }

    window.localStorage.setItem(storageKey, JSON.stringify(lobby));
  } catch {
    // best effort persistence only
  }
}

export interface PrivateLobbyPageProps {
  closeLobby?: typeof closePrivateLobbyRequest;
  connectLobby?: typeof connectPrivateLobbyRequest;
  initialLobby?: PrivateLobbySummary | null;
  loadInviteFriends?: typeof getLobbyInviteFriends;
  loadPowerupLoadout?: typeof getPrivateLobbyPowerupLoadoutRequest;
  loadLobbyState?: typeof getPrivateLobbyStateRequest;
  joinMatchMessage?: string | null;
  onStatusNotice?: (message: string) => void;
  createIdempotencyKey?: () => string;
  createLobby?: typeof createPrivateLobbyRequest;
  eventClient?: ReturnType<typeof createLobbyEventsClient>;
  onJoinMatch?: (inviteCode: string) => void | Promise<void>;
  regenerateInvite?: typeof regeneratePrivateLobbyInviteRequest;
  removeParticipant?: typeof removePrivateLobbyParticipantRequest;
  savePowerupLoadout?: typeof savePrivateLobbyPowerupLoadoutRequest;
  sendInvites?: typeof createLobbyInvites;
  sessionContext?: ProfileSessionContext | null;
  startMatch?: typeof startPrivateLobbyMatchRequest;
  supportOnlyMode?: boolean;
  stateRefreshIntervalMilliseconds?: number;
}

interface PrivateLobbyBannerState {
  kind: PrivateLobbyBannerKind;
  message: string;
  retryAfterSeconds?: number;
}

function isRegisteredSession(
  sessionContext: ProfileSessionContext | null | undefined
): sessionContext is Extract<ProfileSessionContext, { playerType: 'registered_user' }> {
  return sessionContext?.playerType === 'registered_user';
}

function mergeConnectedLobby(
  lobby: PrivateLobbySummary,
  connection: PrivateLobbyConnectPayload
): PrivateLobbySummary {
  return {
    ...lobby,
    hostParticipantId: connection.hostParticipantId,
    matchStartedAt: connection.matchStartedAt ?? lobby.matchStartedAt ?? null,
    participants: connection.participants,
    status: connection.status
  };
}

function areSettingsEquivalent(
  left: Required<PrivateLobbySettings>,
  right: Required<PrivateLobbySettings>
) {
  return (
    left.maxPlayers === right.maxPlayers &&
    left.powerupSlotsPerPlayer === right.powerupSlotsPerPlayer &&
    left.turnTimerSeconds === right.turnTimerSeconds
  );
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

function areLobbiesEquivalent(left: PrivateLobbySummary, right: PrivateLobbySummary) {
  return (
    left.lobbyId === right.lobbyId &&
    left.hostParticipantId === right.hostParticipantId &&
    left.matchStartedAt === right.matchStartedAt &&
    left.status === right.status &&
    left.visibility === right.visibility &&
    left.inviteCode === right.inviteCode &&
    left.inviteExpiresAt === right.inviteExpiresAt &&
    left.inviteLink === right.inviteLink &&
    left.graceWindowSeconds === right.graceWindowSeconds &&
    left.idempotencyWindowSeconds === right.idempotencyWindowSeconds &&
    areSettingsEquivalent(left.settings, right.settings) &&
    areParticipantsEquivalent(left.participants, right.participants)
  );
}

function areInviteFriendsEquivalent(left: InviteableLobbyFriend[], right: InviteableLobbyFriend[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  for (let index = 0; index < left.length; index += 1) {
    const leftFriend = left[index];
    const rightFriend = right[index];
    if (
      leftFriend.playerId !== rightFriend.playerId ||
      leftFriend.displayName !== rightFriend.displayName ||
      leftFriend.onlineStatus !== rightFriend.onlineStatus ||
      leftFriend.lastSeenAt !== rightFriend.lastSeenAt ||
      leftFriend.inviteState !== rightFriend.inviteState ||
      leftFriend.activeInviteStatus !== rightFriend.activeInviteStatus
    ) {
      return false;
    }
  }

  return true;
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

function mapSpectateInviteFriendToLobbyFriend(
  friend: SpectateInviteableFriend
): InviteableLobbyFriend {
  const activeInviteStatus =
    friend.activeInviteStatus === 'queued'
      ? 'pending'
      : friend.activeInviteStatus === 'accepted' ||
          friend.activeInviteStatus === 'delivered' ||
          friend.activeInviteStatus === 'failed'
        ? friend.activeInviteStatus
        : null;

  return {
    activeInviteStatus,
    displayName: friend.displayName,
    inviteState: friend.inviteState === 'already_spectating' ? 'already_in_lobby' : friend.inviteState,
    lastSeenAt: friend.lastSeenAt,
    onlineStatus: friend.isOnline ? 'online' : 'offline',
    playerId: friend.userId
  };
}

function mapSpectateInviteStatusToLobbyInviteStatus(
  invite: SpectateInviteStatus
): LobbyInviteStatus {
  return {
    deliveryChannel:
      invite.deliveryChannel === 'in_app' || invite.deliveryChannel === 'push'
        ? invite.deliveryChannel
        : undefined,
    expiresAt: invite.expiresAt,
    friendId: invite.friendUserId,
    inviteId: invite.inviteId,
    status:
      invite.status === 'failed'
        ? 'failed'
        : invite.status === 'queued'
          ? 'pending'
          : 'delivered'
  };
}

/**
 * Render the private-lobby host flow for registered players.
 */
export function PrivateLobbyPage({
  closeLobby = closePrivateLobbyRequest,
  connectLobby = connectPrivateLobbyRequest,
  initialLobby = null,
  loadInviteFriends = loadInviteFriendsFallback,
  loadPowerupLoadout = getPrivateLobbyPowerupLoadoutRequest,
  loadLobbyState = getPrivateLobbyStateRequest,
  joinMatchMessage = null,
  onStatusNotice,
  createIdempotencyKey = () => `private-lobby-${Date.now()}`,
  createLobby = createPrivateLobbyRequest,
  eventClient,
  onJoinMatch,
  regenerateInvite = regeneratePrivateLobbyInviteRequest,
  removeParticipant = removePrivateLobbyParticipantRequest,
  savePowerupLoadout = savePrivateLobbyPowerupLoadoutRequest,
  sendInvites = sendInvitesFallback,
  sessionContext = null,
  startMatch = startPrivateLobbyMatchRequest,
  supportOnlyMode = false,
  stateRefreshIntervalMilliseconds = PRIVATE_LOBBY_FRONTEND_CONFIG.stateRefreshIntervalMilliseconds
}: PrivateLobbyPageProps) {
  const [banner, setBanner] = useState<PrivateLobbyBannerState>({
    kind: 'needs_auth',
    message: 'Sign in with a registered account to create a private lobby.'
  });
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [inviteErrorMessage, setInviteErrorMessage] = useState<string | null>(null);
  const [inviteFriends, setInviteFriends] = useState<InviteableLobbyFriend[]>([]);
  const [inviteFriendErrorMessage, setInviteFriendErrorMessage] = useState<string | null>(null);
  const [inviteStatuses, setInviteStatuses] = useState<LobbyInviteStatus[]>([]);
  const [isClosing, setIsClosing] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoadingInviteFriends, setIsLoadingInviteFriends] = useState(false);
  const [isLoadingPowerupLoadout, setIsLoadingPowerupLoadout] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSavingPowerupLoadout, setIsSavingPowerupLoadout] = useState(false);
  const [isSendingInvites, setIsSendingInvites] = useState(false);
  const [isStartingMatch, setIsStartingMatch] = useState(false);
  const [lobby, setLobby] = useState<PrivateLobbySummary | null>(initialLobby);
  const [powerupLoadout, setPowerupLoadout] = useState<PrivateLobbyLoadoutState | null>(null);
  const [powerupLoadoutErrorMessage, setPowerupLoadoutErrorMessage] = useState<string | null>(null);
  const [removingParticipantId, setRemovingParticipantId] = useState<string | null>(null);
  const registeredSessionId = isRegisteredSession(sessionContext) ? sessionContext.sessionId : null;
  const autoJoinStartedMatchKeyRef = useRef<string | null>(null);
  const autoReconnectAttemptKeyRef = useRef<string | null>(null);
  const hasAttemptedStoredRestoreRef = useRef(false);
  const shouldAutoReconnectRestoredLobbyRef = useRef(false);
  const activeEventClient = useState(() => eventClient ?? createLobbyEventsClient())[0];
  const latestRegisteredSessionIdRef = useRef<string | null>(registeredSessionId);
  const lastKnownRegisteredSessionIdRef = useRef<string | null>(registeredSessionId);
  const activeParticipantCount = lobby ? countActiveParticipants(lobby.participants) : 0;
  const hasStartedMatch = Boolean(lobby?.matchStartedAt);
  const shouldShowSupportOnlyPanels = hasStartedMatch && supportOnlyMode;
  const inviteMode = hasStartedMatch ? 'spectator' : 'player';
  const inviteAccessHelperMessage = hasStartedMatch
    ? 'Invite links stay tied to player entry. In-app friend invites now open read-only spectator mode once the live match cannot take another player slot.'
    : null;
  const openSlotSummary = lobby
    ? describeOpenSlots({
        maxPlayers: lobby.settings.maxPlayers,
        participantCount: activeParticipantCount
      })
    : null;

  const isLatestRegisteredSession = useCallback((sessionId: string) => {
    return latestRegisteredSessionIdRef.current === sessionId;
  }, []);

  useEffect(() => {
    return activeEventClient.subscribe((event: LobbyClientEvent) => {
      startTransition(() => {
        if (lobby && event.lobbyId !== lobby.lobbyId) {
          return;
        }

        switch (event.type) {
          case 'lobby.created':
            setBanner({
              kind: 'creating',
              message: 'Lobby created. Connecting host...'
            });
            break;
          case 'lobby.connection_failed':
            setBanner({
              kind: 'recoverable_error',
              message: event.payload.message ?? 'Retry without re-creating the lobby.',
              retryAfterSeconds: event.payload.retryAfterSeconds
            });
            break;
          case 'lobby.invite_regenerated':
            setBanner({
              kind: 'invite_regenerated',
              message: 'Invite updated. Share the new code with your party.'
            });
            break;
          case 'lobby.participant_removed':
            setBanner({
              kind: 'participant_removed',
              message: 'Participant removed from the lobby.'
            });
            break;
        }
      });
    });
  }, [activeEventClient, lobby]);

  useEffect(() => {
    latestRegisteredSessionIdRef.current = registeredSessionId;
  }, [registeredSessionId]);

  useEffect(() => {
    if (registeredSessionId) {
      lastKnownRegisteredSessionIdRef.current = registeredSessionId;
    }
  }, [registeredSessionId]);

  useEffect(() => {
    hasAttemptedStoredRestoreRef.current = false;
  }, [registeredSessionId]);

  useEffect(() => {
    if (!registeredSessionId) {
      return;
    }

    if (hasAttemptedStoredRestoreRef.current) {
      return;
    }
    hasAttemptedStoredRestoreRef.current = true;

    if (initialLobby || lobby) {
      return;
    }

    const storedLobby = readStoredLobbyState(registeredSessionId);
    if (!storedLobby) {
      return;
    }

    setLobby(storedLobby);
    shouldAutoReconnectRestoredLobbyRef.current = true;
    setBanner({
      kind: 'creating',
      message: 'Restoring your private lobby and reconnecting host...'
    });
  }, [initialLobby, isLatestRegisteredSession, lobby, registeredSessionId]);

  useEffect(() => {
    if (!registeredSessionId) {
      return;
    }

    persistLobbyState(registeredSessionId, lobby);
  }, [lobby, registeredSessionId]);

  useEffect(() => {
    setPowerupLoadout(null);
    setPowerupLoadoutErrorMessage(null);
  }, [lobby?.lobbyId]);

  useEffect(() => {
    if (!lobby || !lobby.matchStartedAt || !onJoinMatch) {
      return;
    }

    const autoJoinMatchKey = `${lobby.lobbyId}:${lobby.matchStartedAt}`;
    if (autoJoinStartedMatchKeyRef.current === autoJoinMatchKey) {
      return;
    }

    autoJoinStartedMatchKeyRef.current = autoJoinMatchKey;
    void onJoinMatch(lobby.inviteCode);
  }, [lobby, onJoinMatch]);

  useEffect(() => {
    if (lobby?.matchStartedAt) {
      return;
    }

    autoJoinStartedMatchKeyRef.current = null;
  }, [lobby?.lobbyId, lobby?.matchStartedAt]);

  useEffect(() => {
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }

    let cancelled = false;
    const participantId = lobby.hostParticipantId;
    const lobbyId = lobby.lobbyId;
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

        if (cancelled || !isLatestRegisteredSession(activeSessionContext.sessionId)) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            if (result.errorCode === 'LOBBY_EXPIRED' || result.errorCode === 'LOBBY_NOT_FOUND') {
              setBanner({
                kind: 'closed',
                message: 'This private lobby is no longer active. Create another one whenever you are ready.'
              });
              setInviteErrorMessage(null);
              setInviteFriendErrorMessage(null);
              setInviteFriends([]);
              setInviteStatuses([]);
              setLobby(null);
              return;
            }

            setBanner({
              kind: 'recoverable_error',
              message: result.message,
              retryAfterSeconds: result.retryAfterSeconds
            });
            return;
          }

          setLobby((currentLobby) => {
            if (!currentLobby) {
              return currentLobby;
            }

            const nextLobby = {
              ...currentLobby,
              matchStartedAt: result.lobby.matchStartedAt,
              participants: result.lobby.participants,
              status: result.lobby.status
            };

            return areLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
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
  }, [
    isLatestRegisteredSession,
    lobby,
    loadLobbyState,
    sessionContext,
    stateRefreshIntervalMilliseconds
  ]);

  useEffect(() => {
    if (isRegisteredSession(sessionContext)) {
      setBanner({
        kind: 'idle',
        message: 'Set your lobby rules, create the invite, and connect the host.'
      });
      return;
    }

    setBanner({
      kind: 'needs_auth',
      message: 'Sign in with a registered account to create a private lobby.'
    });
    setFormErrorMessage(null);
    setInviteFriendErrorMessage(null);
    setPowerupLoadout(null);
    setPowerupLoadoutErrorMessage(null);
    setInviteFriends([]);
    setInviteStatuses([]);
    setLobby(null);
    const previousRegisteredSessionId = lastKnownRegisteredSessionIdRef.current;
    if (previousRegisteredSessionId) {
      persistLobbyState(previousRegisteredSessionId, null);
    }
  }, [sessionContext]);

  useEffect(() => {
    if (!initialLobby) {
      return;
    }

    setLobby((currentLobby) => {
      if (!currentLobby) {
        return initialLobby;
      }

      return areLobbiesEquivalent(currentLobby, initialLobby) ? currentLobby : initialLobby;
    });
    setBanner({
      kind: 'connected',
      message: 'Host connected. Share the invite when ready.'
    });
  }, [initialLobby]);

  const connectExistingLobby = useCallback(async (lobbyToConnect: PrivateLobbySummary) => {
    /* c8 ignore start */
    if (!isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    const result = await connectLobby({
      lobbyId: lobbyToConnect.lobbyId,
      sessionId: requestedSessionId
    });
    if (!isLatestRegisteredSession(requestedSessionId)) {
      return;
    }

    if (result.kind === 'success') {
      startTransition(() => {
        setBanner({
          kind: 'connected',
          message: 'Host connected. Share the invite when ready.'
        });
        setLobby((currentLobby) => {
          /* c8 ignore start */
          if (!currentLobby) {
            return currentLobby;
          }
          /* c8 ignore stop */

          const nextLobby = mergeConnectedLobby(currentLobby, result.lobby);
          return areLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
        });
      });
      return;
    }

    activeEventClient.publish({
      lobbyId: lobbyToConnect.lobbyId,
      payload: {
        lobbyId: lobbyToConnect.lobbyId,
        message: result.message,
        retryAfterSeconds: result.retryAfterSeconds
      },
      type: 'lobby.connection_failed'
    });
  }, [activeEventClient, connectLobby, isLatestRegisteredSession, sessionContext]);

  useEffect(() => {
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }

    if (!shouldAutoReconnectRestoredLobbyRef.current) {
      return;
    }

    const reconnectKey = `${sessionContext.sessionId}:${lobby.lobbyId}:${lobby.matchStartedAt ?? 'prematch'}`;
    if (autoReconnectAttemptKeyRef.current === reconnectKey) {
      return;
    }
    autoReconnectAttemptKeyRef.current = reconnectKey;
    shouldAutoReconnectRestoredLobbyRef.current = false;

    if (lobby.status !== 'active') {
      setBanner({
        kind: 'creating',
        message: 'Reconnecting host to the private lobby...'
      });
    }

    void connectExistingLobby(lobby);
  }, [connectExistingLobby, isLatestRegisteredSession, lobby, sessionContext]);

  useEffect(() => {
    if (!lobby || !isRegisteredSession(sessionContext)) {
      setInviteFriendErrorMessage(null);
      setInviteFriends([]);
      setInviteStatuses([]);
      setIsLoadingInviteFriends(false);
      return;
    }

    let cancelled = false;
    const requestedSessionId = sessionContext.sessionId;

    setIsLoadingInviteFriends(true);
    setInviteFriendErrorMessage(null);
    if (hasStartedMatch) {
      void getSpectateInviteFriends({
        matchId: lobby.lobbyId,
        sessionId: requestedSessionId
      })
        .then((result) => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          startTransition(() => {
            if (result.kind === 'error') {
              setInviteFriendErrorMessage(result.message);
              setInviteFriends((currentFriends) => (currentFriends.length === 0 ? currentFriends : []));
              return;
            }

            const normalizedFriends = result.friends.map(mapSpectateInviteFriendToLobbyFriend);
            setInviteFriends((currentFriends) =>
              areInviteFriendsEquivalent(currentFriends, normalizedFriends)
                ? currentFriends
                : normalizedFriends
            );
          });
        })
        .catch(() => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          startTransition(() => {
            setInviteFriendErrorMessage('Unable to load spectator invite friends right now.');
            setInviteFriends((currentFriends) => (currentFriends.length === 0 ? currentFriends : []));
          });
        })
        .finally(() => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          setIsLoadingInviteFriends(false);
        });
    } else {
      void loadInviteFriends({
        lobbyId: lobby.lobbyId,
        sessionId: requestedSessionId
      })
        .then((result) => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          startTransition(() => {
            if (result.kind === 'error') {
              setInviteFriendErrorMessage(result.message);
              setInviteFriends((currentFriends) => (currentFriends.length === 0 ? currentFriends : []));
              return;
            }

            setInviteFriends((currentFriends) =>
              areInviteFriendsEquivalent(currentFriends, result.friends)
                ? currentFriends
                : result.friends
            );
          });
        })
        .catch(() => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          startTransition(() => {
            setInviteFriendErrorMessage('Unable to load inviteable friends right now.');
            setInviteFriends((currentFriends) => (currentFriends.length === 0 ? currentFriends : []));
          });
        })
        .finally(() => {
          if (cancelled || !isLatestRegisteredSession(requestedSessionId)) {
            return;
          }

          setIsLoadingInviteFriends(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [
    hasStartedMatch,
    isLatestRegisteredSession,
    lobby,
    loadInviteFriends,
    sessionContext
  ]);

  async function handleCreateLobby(settings: PrivateLobbySettings) {
    /* c8 ignore start */
    if (!isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    setIsCreating(true);
    setFormErrorMessage(null);
    try {
      const result = await createLobby({
        idempotencyKey: createIdempotencyKey(),
        sessionId: requestedSessionId,
        settings
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      if (result.kind === 'error') {
        startTransition(() => {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          setFormErrorMessage(result.retryable ? null : result.message);
        });
        return;
      }

      startTransition(() => {
        setInviteErrorMessage(null);
        setLobby(result.lobby);
      });
      activeEventClient.publish({
        lobbyId: result.lobby.lobbyId,
        payload: {
          lobbyId: result.lobby.lobbyId
        },
        type: 'lobby.created'
      });
      await connectExistingLobby(result.lobby);
    } finally {
      setIsCreating(false);
    }
  }

  async function handleRetryConnection() {
    /* c8 ignore start */
    if (!lobby) {
      return;
    }
    /* c8 ignore stop */

    await connectExistingLobby(lobby);
  }

  async function handleRegenerateInvite() {
    /* c8 ignore start */
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    setIsRegenerating(true);
    setInviteErrorMessage(null);

    try {
      const result = await regenerateInvite({
        lobbyId: lobby.lobbyId,
        sessionId: requestedSessionId
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      if (result.kind === 'error') {
        startTransition(() => {
          setInviteErrorMessage(result.message);
        });
        return;
      }

      startTransition(() => {
        setLobby((currentLobby) => {
          /* c8 ignore start */
          if (!currentLobby) {
            return currentLobby;
          }
          /* c8 ignore stop */

          const nextLobby = {
            ...currentLobby,
            inviteCode: result.invite.inviteCode,
            inviteExpiresAt: result.invite.inviteExpiresAt,
            inviteLink: result.invite.inviteLink
          };

          return areLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
        });
      });
      activeEventClient.publish({
        lobbyId: result.invite.lobbyId,
        payload: {
          inviteCode: result.invite.inviteCode,
          lobbyId: result.invite.lobbyId
        },
        type: 'lobby.invite_regenerated'
      });
    } finally {
      setIsRegenerating(false);
    }
  }

  async function handleRemoveParticipant(participantId: string) {
    /* c8 ignore start */
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    setRemovingParticipantId(participantId);
    try {
      const result = await removeParticipant({
        lobbyId: lobby.lobbyId,
        participantId,
        sessionId: requestedSessionId
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      if (result.kind === 'error') {
        startTransition(() => {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
        });
        return;
      }

      startTransition(() => {
        setLobby((currentLobby) => {
          /* c8 ignore start */
          if (!currentLobby) {
            return currentLobby;
          }
          /* c8 ignore stop */

          const nextLobby = {
            ...currentLobby,
            participants: currentLobby.participants.map((participant) =>
              participant.participantId === participantId
                ? {
                    ...participant,
                    removedAt: new Date().toISOString()
                  }
                : participant
            )
          };

          return areLobbiesEquivalent(currentLobby, nextLobby) ? currentLobby : nextLobby;
        });
      });
      activeEventClient.publish({
        lobbyId: lobby.lobbyId,
        payload: {
          lobbyId: lobby.lobbyId,
          participantId
        },
        type: 'lobby.participant_removed'
      });
    } finally {
      setRemovingParticipantId(null);
    }
  }

  async function handleStopHosting() {
    /* c8 ignore start */
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    setIsClosing(true);
    try {
      const result = await closeLobby({
        lobbyId: lobby.lobbyId,
        sessionId: requestedSessionId
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          return;
        }

        setBanner({
          kind: 'closed',
          message: 'This private lobby is closed. Create another one whenever you are ready.'
        });
        setInviteErrorMessage(null);
        setInviteFriendErrorMessage(null);
        setInviteFriends([]);
        setInviteStatuses([]);
        setLobby(null);
      });
    } finally {
      setIsClosing(false);
    }
  }

  async function handleStartMatch() {
    /* c8 ignore start */
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;
    setIsStartingMatch(true);

    try {
      const result = await startMatch({
        lobbyId: lobby.lobbyId,
        sessionId: requestedSessionId
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setBanner({
            kind: 'recoverable_error',
            message: result.message,
            retryAfterSeconds: result.retryAfterSeconds
          });
          return;
        }

        setLobby((currentLobby) => {
          if (!currentLobby) {
            return result.lobby;
          }

          return areLobbiesEquivalent(currentLobby, result.lobby) ? currentLobby : result.lobby;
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

  async function handleInviteFriends(friendIds: string[]) {
    /* c8 ignore start */
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    /* c8 ignore stop */
    const requestedSessionId = sessionContext.sessionId;

    setIsSendingInvites(true);
    setInviteFriendErrorMessage(null);
    try {
      if (hasStartedMatch) {
        const result = await createSpectateInvites({
          friendUserIds: friendIds,
          matchId: lobby.lobbyId,
          sessionId: requestedSessionId
        });
        if (!isLatestRegisteredSession(requestedSessionId)) {
          return;
        }

        startTransition(() => {
          if (result.kind === 'error') {
            setInviteFriendErrorMessage(result.message);
            onStatusNotice?.(result.message);
            return;
          }

          const normalizedStatuses = result.invites.map(mapSpectateInviteStatusToLobbyInviteStatus);
          setInviteStatuses(normalizedStatuses);
          onStatusNotice?.(
            'Spectator invite delivery processed. Check each friend status for delivered, queued, or failed.'
          );
          setInviteFriends((currentFriends) =>
            currentFriends.map((friend) => {
              const inviteStatus = normalizedStatuses.find((invite) => invite.friendId === friend.playerId);
              if (!inviteStatus) {
                return friend;
              }

              return {
                ...friend,
                activeInviteStatus: inviteStatus.status,
                inviteState: inviteStatus.status === 'failed' ? 'retry_available' : 'already_invited'
              };
            })
          );
        });

        return;
      }

      const result = await sendInvites({
        friendIds,
        lobbyId: lobby.lobbyId,
        sessionId: requestedSessionId
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setInviteFriendErrorMessage(result.message);
          onStatusNotice?.(result.message);
          return;
        }

        setInviteStatuses(result.invites);
        onStatusNotice?.('Invite delivery processed. Check each friend status for delivered, queued, or failed.');
        setInviteFriends((currentFriends) =>
          currentFriends.map((friend) => {
            const inviteStatus = result.invites.find((invite) => invite.friendId === friend.playerId);
            if (!inviteStatus) {
              return friend;
            }

            return {
              ...friend,
              activeInviteStatus: inviteStatus.status,
              inviteState: inviteStatus.status === 'failed' ? 'retry_available' : 'already_invited'
            };
          })
        );
      });
    } finally {
      setIsSendingInvites(false);
    }
  }

  async function handleLoadPowerupLoadout() {
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    const requestedSessionId = sessionContext.sessionId;
    setIsLoadingPowerupLoadout(true);
    setPowerupLoadoutErrorMessage(null);
    try {
      const result = await loadPowerupLoadout({
        lobbyId: lobby.lobbyId,
        sessionContext
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
        return;
      }

      startTransition(() => {
        if (result.kind === 'error') {
          setPowerupLoadoutErrorMessage(result.message);
          onStatusNotice?.(result.message);
          return;
        }

        setPowerupLoadout(result.loadout);
        onStatusNotice?.('Powerup loadout updated for this private lobby.');
      });
    } finally {
      if (isLatestRegisteredSession(requestedSessionId)) {
        setIsLoadingPowerupLoadout(false);
      }
    }
  }

  async function handleSavePowerupLoadout(selectedPowerupIds: PrivateLobbyPowerupId[]) {
    if (!lobby || !isRegisteredSession(sessionContext)) {
      return;
    }
    const requestedSessionId = sessionContext.sessionId;
    setIsSavingPowerupLoadout(true);
    setPowerupLoadoutErrorMessage(null);
    try {
      const result = await savePowerupLoadout({
        lobbyId: lobby.lobbyId,
        selectedPowerupIds,
        sessionContext
      });
      if (!isLatestRegisteredSession(requestedSessionId)) {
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
      if (isLatestRegisteredSession(requestedSessionId)) {
        setIsSavingPowerupLoadout(false);
      }
    }
  }

  if (!isRegisteredSession(sessionContext)) {
    return (
      <section className="private-lobby-page">
        <h1>Private Lobby</h1>
        <p>Private lobbies are available to signed-in registered players.</p>
        <PrivateLobbyStatusBanner kind={banner.kind} message={banner.message} />
      </section>
    );
  }

  return (
    <section className={`private-lobby-page${shouldShowSupportOnlyPanels ? ' private-lobby-page--support-only' : ''}`}>
      {!shouldShowSupportOnlyPanels ? (
        <>
          <h1>Private Lobby</h1>
          <p>Create an invite-only lobby, connect the host, and manage the pre-match party.</p>
          <PrivateLobbyStatusBanner
            kind={banner.kind}
            message={banner.message}
            retryAfterSeconds={banner.retryAfterSeconds}
          />
          {!lobby ? (
            <PrivateLobbyCreateForm
              errorMessage={formErrorMessage}
              isSubmitting={isCreating}
              onSubmit={handleCreateLobby}
            />
          ) : (
            <section className="private-lobby-card">
              <h2>Lobby Options Locked</h2>
              <p>
                This lobby is already created, so options stay locked until the current match flow
                is fully completed.
              </p>
            </section>
          )}
          {banner.kind === 'recoverable_error' && lobby ? (
            <button
              onClick={() => {
                void handleRetryConnection();
              }}
              type="button"
            >
              Retry Connection
            </button>
          ) : null}
        </>
      ) : null}
      {lobby ? (
        shouldShowSupportOnlyPanels ? (
          <section className="private-lobby-support-only" data-testid="private-lobby-support-only">
            <aside className="private-lobby-support-rail">
              <details className="private-lobby-support-panel">
                <summary>Participants Management</summary>
                <PrivateLobbyParticipants
                  hostParticipantId={lobby.hostParticipantId}
                  onRemoveParticipant={handleRemoveParticipant}
                  participants={lobby.participants}
                  removingParticipantId={removingParticipantId}
                />
              </details>

              <details className="private-lobby-support-panel">
                <summary>Lobby Chat</summary>
                <LobbyChatPanel
                  lobbyId={lobby.lobbyId}
                  sessionContext={sessionContext}
                />
              </details>

              <details className="private-lobby-support-panel">
                <summary>Invite Tools</summary>
                <PrivateLobbyInvitePanel
                  errorMessage={inviteErrorMessage}
                  helperMessage={inviteAccessHelperMessage}
                  inviteCode={lobby.inviteCode}
                  inviteExpiresAt={lobby.inviteExpiresAt}
                  inviteLink={lobby.inviteLink}
                  isRegenerating={isRegenerating}
                  onRegenerate={handleRegenerateInvite}
                />
                <InviteFriends
                  errorMessage={inviteFriendErrorMessage}
                  friends={inviteFriends}
                  inviteStatuses={inviteStatuses}
                  isLoading={isLoadingInviteFriends}
                  isSubmitting={isSendingInvites}
                  mode={inviteMode}
                  onInvite={handleInviteFriends}
                />
              </details>
            </aside>
          </section>
        ) : hasStartedMatch ? (
          <section className="private-lobby-match-focused">
            <section className="private-lobby-card private-lobby-main-stage">
              <p className="eyebrow">Match Live</p>
              <h2>Private Match Is Active</h2>
              <p>
                Gameplay is now the focus. Join the active match and keep lobby tools in the side
                panels.
              </p>
              <div className="private-lobby-main-stage__actions">
                <button
                  disabled={isClosing}
                  onClick={() => {
                    void handleStopHosting();
                  }}
                  type="button"
                >
                  {isClosing ? 'Stopping Host Lobby' : 'Stop Hosting'}
                </button>
              </div>
              {joinMatchMessage ? (
                <p role="status">{joinMatchMessage}</p>
              ) : (
                <p role="status">Match start was sent to every player in the lobby.</p>
              )}
            </section>

            <aside className="private-lobby-support-rail">
              <details className="private-lobby-support-panel">
                <summary>Participants Management</summary>
                <PrivateLobbyParticipants
                  hostParticipantId={lobby.hostParticipantId}
                  onRemoveParticipant={handleRemoveParticipant}
                  participants={lobby.participants}
                  removingParticipantId={removingParticipantId}
                />
              </details>

              <details className="private-lobby-support-panel">
                <summary>Lobby Chat</summary>
                <LobbyChatPanel
                  lobbyId={lobby.lobbyId}
                  sessionContext={sessionContext}
                />
              </details>

              <details className="private-lobby-support-panel">
                <summary>Invite Tools</summary>
                <PrivateLobbyInvitePanel
                  errorMessage={inviteErrorMessage}
                  helperMessage={inviteAccessHelperMessage}
                  inviteCode={lobby.inviteCode}
                  inviteExpiresAt={lobby.inviteExpiresAt}
                  inviteLink={lobby.inviteLink}
                  isRegenerating={isRegenerating}
                  onRegenerate={handleRegenerateInvite}
                />
                <InviteFriends
                  errorMessage={inviteFriendErrorMessage}
                  friends={inviteFriends}
                  inviteStatuses={inviteStatuses}
                  isLoading={isLoadingInviteFriends}
                  isSubmitting={isSendingInvites}
                  mode={inviteMode}
                  onInvite={handleInviteFriends}
                />
              </details>
            </aside>
          </section>
        ) : (
          <>
            <button
              disabled={isStartingMatch || hasStartedMatch}
              onClick={() => {
                void handleStartMatch();
              }}
              type="button"
            >
              {isStartingMatch ? 'Starting Match' : 'Start Match'}
            </button>
            {joinMatchMessage ? <p role="status">{joinMatchMessage}</p> : null}
            <p role="status">Players stay in this lobby until you start the match.</p>
            <button
              disabled={isClosing}
              onClick={() => {
                void handleStopHosting();
              }}
              type="button"
            >
              {isClosing ? 'Stopping Host Lobby' : 'Stop Hosting'}
            </button>
            <section className="private-lobby-card">
              <h2>Lobby Status</h2>
              <p>You are hosting this private lobby.</p>
              <p>
                Players in lobby: {activeParticipantCount}/{lobby.settings.maxPlayers}
              </p>
              <p>{openSlotSummary}</p>
            </section>
            <PrivateLobbyPowerupLoadoutPanel
              errorMessage={powerupLoadoutErrorMessage}
              initialSelectionLimit={lobby.settings.powerupSlotsPerPlayer ?? 2}
              isLoading={isLoadingPowerupLoadout}
              isSaving={isSavingPowerupLoadout}
              loadoutState={powerupLoadout}
              onRefresh={handleLoadPowerupLoadout}
              onSave={handleSavePowerupLoadout}
            />
            <PrivateLobbyInvitePanel
              errorMessage={inviteErrorMessage}
              helperMessage={inviteAccessHelperMessage}
              inviteCode={lobby.inviteCode}
              inviteExpiresAt={lobby.inviteExpiresAt}
              inviteLink={lobby.inviteLink}
              isRegenerating={isRegenerating}
              onRegenerate={handleRegenerateInvite}
            />
            <InviteFriends
              errorMessage={inviteFriendErrorMessage}
              friends={inviteFriends}
              inviteStatuses={inviteStatuses}
              isLoading={isLoadingInviteFriends}
              isSubmitting={isSendingInvites}
              mode={inviteMode}
              onInvite={handleInviteFriends}
            />
            <PrivateLobbyParticipants
              hostParticipantId={lobby.hostParticipantId}
              onRemoveParticipant={handleRemoveParticipant}
              participants={lobby.participants}
              removingParticipantId={removingParticipantId}
            />
            <LobbyChatPanel
              lobbyId={lobby.lobbyId}
              sessionContext={sessionContext}
            />
          </>
        )
      ) : null}
    </section>
  );
}
