/* Purpose: Handle UC-17 lobby invites, including live-match spectator fallback when player slots are unavailable. */
import { randomUUID } from 'node:crypto';
import { LOBBY_INVITE_CONFIG } from '../config/lobbyInviteConfig.js';
import { createInviteCredentialRecord } from '../models/lobby.js';
import {
  createLobbyInviteRecord,
  createReservationExpiry,
  isInviteExpired,
  isReservationActive,
  LOBBY_INVITE_STATUS
} from '../models/lobbyInvite.js';
import { INVITE_CREDENTIAL_STATUS, LOBBY_ERROR_CODES } from '../types/lobby.js';
import { createLobbyInviteStreamId } from './realtime/lobbyInviteEvents.js';
import { resolveRegisteredPlayerDisplayName } from './registeredPlayerDisplayName.js';

/**
 * Create the private-lobby invite service.
 * @param {{
 *   friendPresenceService?: ReturnType<import('./friendPresenceService.js').createFriendPresenceService>,
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   inviteCodeService: ReturnType<import('./inviteCodeService.js').createInviteCodeService>,
 *   inviteDeliveryService?: ReturnType<import('./inviteDeliveryService.js').createInviteDeliveryService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyInviteEventsPublisher?: ReturnType<import('./realtime/lobbyInviteEvents.js').createLobbyInviteEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   spectateRealtimeJoinService?: ReturnType<import('./spectate/spectateRealtimeJoinService.js').createSpectateRealtimeJoinService> | null,
 *   testControls?: { lobbyInviteRealtimeFailuresRemaining?: number }
 * }} options
 */
export function createLobbyInviteService({
  friendPresenceService = null,
  clock,
  errorCatalog,
  inviteCodeService,
  inviteDeliveryService = null,
  lobbyEventsPublisher,
  lobbyInviteEventsPublisher = null,
  lobbyRepository,
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  spectateRealtimeJoinService = null,
  testControls = {}
}) {
  function assertInviteDependencies() {
    if (!friendPresenceService || !inviteDeliveryService) {
      throw new Error('Lobby invite friend-flow dependencies were not provided.');
    }
  }

  function getActiveParticipants(lobby) {
    return lobby.participants.filter((participant) => !participant.removedAt);
  }

  function findParticipantByAccountId(lobby, accountId) {
    return (
      getActiveParticipants(lobby).find((participant) => participant.accountId === accountId) ??
      null
    );
  }

  function hasInvitePermission(lobby, sessionAccountId) {
    if (lobby.hostAccountId === sessionAccountId) {
      return true;
    }

    const participant = findParticipantByAccountId(lobby, sessionAccountId);
    return Boolean(participant?.canInvite);
  }

  function getAuthorizedLobby(lobbyId, sessionAccountId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    if (lobby.hostAccountId !== sessionAccountId) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
    }

    if (lobby.matchStartedAt) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_REMOVAL_FORBIDDEN, {
        message: 'Invite regeneration is only available before the match starts.'
      });
    }

    return lobby;
  }

  function getInviteLobby(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  function getAuthorizedInviteLobby(lobbyId, sessionAccountId) {
    const lobby = getInviteLobby(lobbyId);
    if (!hasInvitePermission(lobby, sessionAccountId)) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_PERMISSION_REQUIRED);
    }

    return lobby;
  }

  function getInviteOrThrow(inviteId, lobbyId) {
    const invite = lobbyRepository.getInvite(inviteId);
    if (!invite || invite.lobbyId !== lobbyId) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_NOT_FOUND);
    }

    return invite;
  }

  function createUniqueInviteCredential(lobbyId) {
    const maximumAttempts = 32;

    for (let attempt = 0; attempt < maximumAttempts; attempt += 1) {
      const inviteCredential = createInviteCredentialRecord(
        inviteCodeService.createInviteCredential({
          lobbyId
        })
      );

      if (!lobbyRepository.findInviteCredential(inviteCredential.inviteCode)) {
        return inviteCredential;
      }
    }

    throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_ID_COLLISION, {
      message: 'Unable to regenerate a unique private lobby invite code.'
    });
  }

  function maybeExpireInvite(invite) {
    if (!isInviteExpired(invite, clock.now())) {
      return invite;
    }

    return lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
      ...currentInvite,
      status: LOBBY_INVITE_STATUS.EXPIRED
    }));
  }

  function getLatestInviteForFriend(lobbyId, friendPlayerId) {
    const invite = lobbyRepository.findLatestInviteForFriend({
      friendPlayerId,
      lobbyId
    });

    return invite ? maybeExpireInvite(invite) : null;
  }

  function getPresenceOrThrow(friendPlayerId) {
    try {
      return friendPresenceService.getPresence(friendPlayerId);
    } catch {
      throw errorCatalog.create(LOBBY_ERROR_CODES.DELIVERY_FAILED, {
        message: 'The friends service is temporarily unavailable. Retry the invite shortly.'
      });
    }
  }

  function listFriendsOrThrow(sessionAccountId) {
    try {
      return friendPresenceService.listFriends(sessionAccountId);
    } catch {
      throw errorCatalog.create(LOBBY_ERROR_CODES.DELIVERY_FAILED, {
        message: 'The friends service is temporarily unavailable. Retry the invite shortly.'
      });
    }
  }

  function isActiveInvite(invite) {
    if (invite.status === LOBBY_INVITE_STATUS.EXPIRED) {
      return false;
    }

    return !isInviteExpired(invite, clock.now());
  }

  function getCurrentInviteCredential(lobby) {
    const currentCredential =
      lobby.inviteCredentials?.find((credential) => credential.inviteCode === lobby.inviteCode) ??
      null;
    if (!currentCredential) {
      return null;
    }

    if (
      currentCredential.status !== INVITE_CREDENTIAL_STATUS.ACTIVE ||
      inviteCodeService.isExpired(currentCredential)
    ) {
      return null;
    }

    return currentCredential;
  }

  function resolveDisplayName(accountId) {
    try {
      const presenceDisplayName = friendPresenceService.getPresence(accountId)?.displayName ?? null;
      return resolveRegisteredPlayerDisplayName({
        accountId,
        fallback: presenceDisplayName ?? accountId,
        playerAccountModel
      });
    } catch {
      return resolveRegisteredPlayerDisplayName({
        accountId,
        fallback: accountId,
        playerAccountModel
      });
    }
  }

  function publishInviteRealtimeEvent(invite, eventType, payload) {
    if (!lobbyInviteEventsPublisher) {
      return;
    }

    const streamIds = [
      createLobbyInviteStreamId({
        accountId: invite.senderPlayerId
      }),
      createLobbyInviteStreamId({
        accountId: invite.friendPlayerId
      })
    ];

    for (const streamId of streamIds) {
      lobbyInviteEventsPublisher.publish({
        eventType,
        payload,
        streamId
      });
    }
  }

  function getReservedSlotCount(lobbyId, inviteIdToExclude = null) {
    return lobbyRepository
      .listLobbyInvites(lobbyId)
      .filter((invite) => invite.inviteId !== inviteIdToExclude)
      .map((invite) => maybeExpireInvite(invite))
      .filter((invite) => invite.status === LOBBY_INVITE_STATUS.ACCEPTED)
      .filter((invite) => isReservationActive(invite, clock.now()))
      .filter((invite) => {
        const joinedParticipant = lobbyRepository
          .getLobby(lobbyId)
          ?.participants.find(
            (participant) =>
              !participant.removedAt && participant.accountId === invite.friendPlayerId
          );

        return !joinedParticipant;
      }).length;
  }

  function shouldOpenAsSpectator({ inviteId, lobby }) {
    if (!spectateRealtimeJoinService || !lobby.matchStartedAt) {
      return false;
    }

    if (!lobby.allowLateJoin) {
      return true;
    }

    const activeParticipants = getActiveParticipants(lobby).length;
    const reservedSlots = getReservedSlotCount(lobby.lobbyId, inviteId);
    return activeParticipants + reservedSlots >= lobby.settings.maxPlayers;
  }

  function buildSpectatorAcceptResponse({ invite, lobby, synchronizedState }) {
    return {
      inviteCode: lobby.inviteCode,
      inviteId: invite.inviteId,
      inviteLink: lobby.inviteLink,
      joinStatus: 'spectating',
      lobbyId: lobby.lobbyId,
      matchId: lobby.lobbyId,
      reservationExpiresAt: null,
      spectatorState: synchronizedState
    };
  }

  function shouldFailRealtimeJoin() {
    if (Number(testControls.lobbyInviteRealtimeFailuresRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.lobbyInviteRealtimeFailuresRemaining -= 1;
    return true;
  }

  return {
    acceptInvite({ inviteId, lobbyId, sessionAccountId }) {
      assertInviteDependencies();

      const lobby = getInviteLobby(lobbyId);
      let invite = getInviteOrThrow(inviteId, lobbyId);
      invite = maybeExpireInvite(invite);

      if (invite.status === LOBBY_INVITE_STATUS.EXPIRED) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_EXPIRED);
      }

      if (invite.friendPlayerId !== sessionAccountId) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVITE_PERMISSION_REQUIRED, {
          message: 'Only the invited friend may accept this invite.'
        });
      }

      const existingParticipant = findParticipantByAccountId(lobby, sessionAccountId);
      if (existingParticipant) {
        return {
          inviteId: invite.inviteId,
          inviteCode: lobby.inviteCode,
          inviteLink: lobby.inviteLink,
          joinStatus: 'joined',
          lobbyId,
          reservationExpiresAt:
            invite.reservationExpiresAt ?? createReservationExpiry(clock.now().toISOString())
        };
      }

      if (
        shouldOpenAsSpectator({
          inviteId: invite.inviteId,
          lobby
        })
      ) {
        let spectatorJoinResult;

        try {
          spectatorJoinResult = spectateRealtimeJoinService.joinSpectator({
            matchId: lobby.lobbyId,
            spectatorUserId: sessionAccountId
          });
        } catch (error) {
          publishInviteRealtimeEvent(invite, 'lobby_invite.join_failed', {
            friendId: invite.friendPlayerId,
            inviteId: invite.inviteId,
            reason: error?.errorCode ?? LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
            retryable: Boolean(error?.retryable)
          });
          throw error;
        }

        const acceptedAt = clock.now().toISOString();
        const acceptedInvite = lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
          ...currentInvite,
          acceptedAt,
          reservationExpiresAt: null,
          status: LOBBY_INVITE_STATUS.ACCEPTED
        }));

        publishInviteRealtimeEvent(acceptedInvite, 'lobby_invite.accepted', {
          friendId: acceptedInvite.friendPlayerId,
          inviteId: acceptedInvite.inviteId,
          joinStatus: 'spectating',
          lobbyId
        });

        return buildSpectatorAcceptResponse({
          invite: acceptedInvite,
          lobby,
          synchronizedState: spectatorJoinResult.synchronizedState
        });
      }

      let acceptedInvite = invite;
      if (!isReservationActive(invite, clock.now())) {
        const activeParticipants = getActiveParticipants(lobby).length;
        const reservedSlots = getReservedSlotCount(lobbyId, invite.inviteId);

        if (activeParticipants + reservedSlots >= lobby.settings.maxPlayers) {
          publishInviteRealtimeEvent(invite, 'lobby_invite.join_failed', {
            friendId: invite.friendPlayerId,
            inviteId: invite.inviteId,
            reason: LOBBY_ERROR_CODES.LOBBY_FULL,
            retryable: false
          });
          throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FULL);
        }

        if (lobby.matchStartedAt && !lobby.allowLateJoin) {
          publishInviteRealtimeEvent(invite, 'lobby_invite.join_failed', {
            friendId: invite.friendPlayerId,
            inviteId: invite.inviteId,
            reason: LOBBY_ERROR_CODES.LATE_JOIN_DENIED,
            retryable: false
          });
          throw errorCatalog.create(LOBBY_ERROR_CODES.LATE_JOIN_DENIED);
        }

        const acceptedAt = clock.now().toISOString();
        acceptedInvite = lobbyRepository.updateInvite(invite.inviteId, (currentInvite) => ({
          ...currentInvite,
          acceptedAt,
          reservationExpiresAt: createReservationExpiry(acceptedAt),
          status: LOBBY_INVITE_STATUS.ACCEPTED
        }));

        publishInviteRealtimeEvent(acceptedInvite, 'lobby_invite.accepted', {
          friendId: acceptedInvite.friendPlayerId,
          inviteId: acceptedInvite.inviteId,
          lobbyId,
          reservationExpiresAt: acceptedInvite.reservationExpiresAt
        });
      }

      if (shouldFailRealtimeJoin()) {
        publishInviteRealtimeEvent(acceptedInvite, 'lobby_invite.join_failed', {
          friendId: acceptedInvite.friendPlayerId,
          inviteId: acceptedInvite.inviteId,
          reason: LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
          retryable: true
        });
        throw errorCatalog.create(LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED, {
          message: 'The realtime connection failed. Retry within the reservation window.',
          retryAfterSeconds: LOBBY_INVITE_CONFIG.reservationWindowSeconds
        });
      }

      let friendPresence = null;
      try {
        friendPresence = friendPresenceService.getPresence(sessionAccountId);
      } catch {
        friendPresence = null;
      }
      const participantId = `participant-${lobbyId}-${randomUUID().slice(0, 8)}`;
      lobbyRepository.addParticipant({
        accountId: sessionAccountId,
        joinedAt: clock.now().toISOString(),
        lobbyId,
        participantId,
        playerId: `account:${sessionAccountId}`,
        playerLabel: resolveRegisteredPlayerDisplayName({
          accountId: sessionAccountId,
          fallback: friendPresence?.displayName ?? sessionAccountId,
          playerAccountModel
        }),
        role: 'invited'
      });

      return {
        inviteId: acceptedInvite.inviteId,
        inviteCode: lobby.inviteCode,
        inviteLink: lobby.inviteLink,
        joinStatus: 'joined',
        lobbyId,
        reservationExpiresAt: acceptedInvite.reservationExpiresAt
      };
    },
    createInvites({ friendIds, lobbyId, message = null, sessionAccountId }) {
      assertInviteDependencies();

      if (!Array.isArray(friendIds) || friendIds.length === 0) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_INVITE_REQUEST);
      }

      const normalizedFriendIds = [...new Set(friendIds.map((friendId) => String(friendId).trim()))]
        .filter(Boolean);
      if (normalizedFriendIds.length === 0 || normalizedFriendIds.length !== friendIds.length) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_INVITE_REQUEST);
      }

      const lobby = getAuthorizedInviteLobby(lobbyId, sessionAccountId);
      const friendPlans = normalizedFriendIds.map((friendPlayerId) => {
        if (friendPlayerId === sessionAccountId) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_INVITE_REQUEST, {
            message: 'Players cannot invite themselves into the same lobby.'
          });
        }

        if (findParticipantByAccountId(lobby, friendPlayerId)) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.FRIEND_ALREADY_IN_LOBBY);
        }

        const existingInvite = getLatestInviteForFriend(lobbyId, friendPlayerId);
        if (
          existingInvite &&
          isActiveInvite(existingInvite) &&
          existingInvite.status !== LOBBY_INVITE_STATUS.FAILED
        ) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.FRIEND_ALREADY_INVITED);
        }

        const presence = getPresenceOrThrow(friendPlayerId);
        if (!presence) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_INVITE_REQUEST, {
            message: 'One or more selected friends could not be resolved.'
          });
        }

        return {
          existingInvite,
          friendPlayerId,
          presence
        };
      });

      const invites = friendPlans.map((plan) => {
        const invite =
          plan.existingInvite && plan.existingInvite.status === LOBBY_INVITE_STATUS.FAILED
            ? plan.existingInvite
            : lobbyRepository.createInvite(
                createLobbyInviteRecord({
                  createdAt: clock.now().toISOString(),
                  friendPlayerId: plan.friendPlayerId,
                  lobbyId,
                  message,
                  senderPlayerId: sessionAccountId
                })
              );

        return inviteDeliveryService.deliverInvite({
          invite,
          presence: plan.presence
        });
      });

      return {
        invites,
        lobbyId
      };
    },
    listReceivedInvites({ sessionAccountId }) {
      assertInviteDependencies();

      const latestInviteByLobbyId = new Map();
      for (const invite of lobbyRepository.listReceivedInvites(sessionAccountId)) {
        const existingInvite = latestInviteByLobbyId.get(invite.lobbyId);
        if (
          !existingInvite ||
          new Date(invite.createdAt).getTime() > new Date(existingInvite.createdAt).getTime()
        ) {
          latestInviteByLobbyId.set(invite.lobbyId, invite);
        }
      }

      return [...latestInviteByLobbyId.values()]
        .map((invite) => maybeExpireInvite(invite))
        .map((invite) => {
          const lobby = lobbyRepository.getLobby(invite.lobbyId);
          if (!lobby) {
            return null;
          }

          const currentInviteCredential = getCurrentInviteCredential(lobby);
          if (!currentInviteCredential) {
            return null;
          }

          if (findParticipantByAccountId(lobby, sessionAccountId)) {
            return null;
          }

          if (
            invite.status === LOBBY_INVITE_STATUS.EXPIRED ||
            invite.status === LOBBY_INVITE_STATUS.FAILED
          ) {
            return null;
          }

          return {
            expiresAt: invite.expiresAt,
            inviteCode: currentInviteCredential.inviteCode,
            inviteId: invite.inviteId,
            inviteLink: currentInviteCredential.inviteLink,
            inviterDisplayName: resolveDisplayName(invite.senderPlayerId),
            lobbyId: invite.lobbyId,
            message: invite.message,
            opensAsSpectator: shouldOpenAsSpectator({
              inviteId: invite.inviteId,
              lobby
            }),
            reservationExpiresAt: invite.reservationExpiresAt,
            sentAt: invite.createdAt,
            status: invite.status
          };
        })
        .filter(Boolean)
        .sort((left, right) => new Date(right.sentAt).getTime() - new Date(left.sentAt).getTime());
    },
    listFriends({ lobbyId, sessionAccountId }) {
      assertInviteDependencies();

      const lobby = getAuthorizedInviteLobby(lobbyId, sessionAccountId);

      return listFriendsOrThrow(sessionAccountId).map((friend) => {
        const latestInvite = getLatestInviteForFriend(lobbyId, friend.playerId);
        const inLobby = Boolean(findParticipantByAccountId(lobby, friend.playerId));
        const hasVisibleInviteStatus = Boolean(
          latestInvite &&
            (isActiveInvite(latestInvite) || latestInvite.status === LOBBY_INVITE_STATUS.FAILED)
        );
        const inviteState = inLobby
          ? 'already_in_lobby'
          : latestInvite &&
              isActiveInvite(latestInvite) &&
              latestInvite.status !== LOBBY_INVITE_STATUS.FAILED
            ? 'already_invited'
            : latestInvite?.status === LOBBY_INVITE_STATUS.FAILED
              ? 'retry_available'
              : 'available';

        return {
          ...friend,
          activeInviteStatus: hasVisibleInviteStatus ? latestInvite.status : null,
          inviteState
        };
      });
    },
    regenerateInvite({ lobbyId, sessionAccountId }) {
      const lobby = getAuthorizedLobby(lobbyId, sessionAccountId);
      const previousInvite = lobby.inviteCredentials.find(
        (credential) => credential.inviteCode === lobby.inviteCode
      );
      const invalidatedInvite = inviteCodeService.invalidateInvite(previousInvite, {
        regeneratedAt: clock.now().toISOString(),
        regeneratedByParticipantId: lobby.hostParticipantId
      });
      const replacementInvite = createUniqueInviteCredential(lobbyId);

      const updatedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        inviteCode: replacementInvite.inviteCode,
        inviteCredentials: currentLobby.inviteCredentials
          .map((credential) =>
            credential.inviteCode === previousInvite.inviteCode ? invalidatedInvite : credential
          )
          .concat(replacementInvite),
        inviteExpiresAt: replacementInvite.expiresAt,
        inviteLink: replacementInvite.inviteLink
      }));

      lobbyEventsPublisher.publish({
        eventType: 'lobby.invite_regenerated',
        lobbyId,
        payload: {
          invalidatedPrevious: true,
          inviteCode: replacementInvite.inviteCode,
          lobbyId
        }
      });

      return updatedLobby;
    }
  };
}
