/* Purpose: Create UC-20 spectate invites, expose inviteable friends, and keep delivery retries duplicate-safe. */
import {
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../../api/errors/spectateInviteErrors.js';
import {
  createSpectateInviteRecord,
  resolveSpectateInviteStatusFromDelivery,
  SPECTATE_DELIVERY_CHANNEL,
  SPECTATE_DELIVERY_STATUS,
  SPECTATE_INVITE_STATUS,
  isSpectateInviteExpired
} from '../../models/SpectateInvite.js';
import { publishSpectateInviteEvent } from '../../realtime/spectateInviteEvents.js';
import { SPECTATE_INVITE_LIMITS } from './spectateInviteRetryPolicy.js';

function resolvePlannedDeliveryChannel(presence) {
  if (presence.pushAvailable === false) {
    return SPECTATE_DELIVERY_CHANNEL.IN_APP;
  }

  return presence.isOnline ? SPECTATE_DELIVERY_CHANNEL.MIXED : SPECTATE_DELIVERY_CHANNEL.PUSH;
}

function resolveInviteState({ activeInviteStatus, alreadySpectating }) {
  if (alreadySpectating) {
    return 'already_spectating';
  }

  if (activeInviteStatus === SPECTATE_INVITE_STATUS.FAILED) {
    return 'retry_available';
  }

  if (
    activeInviteStatus === SPECTATE_INVITE_STATUS.DELIVERED ||
    activeInviteStatus === SPECTATE_INVITE_STATUS.QUEUED
  ) {
    return 'already_invited';
  }

  return 'available';
}

/**
 * Create the spectate invite service.
 * @param {{
 *   clock: { now: () => Date },
 *   friendsPresenceService: ReturnType<import('../friends/friendsPresenceService.js').createFriendsPresenceService>,
 *   rbacGuard: ReturnType<import('../../middleware/rbac.js').createRbacGuard>,
 *   spectateInviteEventsPublisher: ReturnType<import('../../realtime/spectateInviteEvents.js').createSpectateInviteEventsPublisher>,
 *   spectateInviteMetrics: ReturnType<import('./spectateInviteMetrics.js').createSpectateInviteMetrics>,
 *   spectateInviteNotifier: ReturnType<import('../../notifications/spectateInviteNotifier.js').createSpectateInviteNotifier>,
 *   spectateInviteRepository: ReturnType<import('./spectateInviteRepository.js').createSpectateInviteRepository>,
 *   spectateInviteRetryPolicy: ReturnType<import('./spectateInviteRetryPolicy.js').createSpectateInviteRetryPolicy>
 * }} options
 */
export function createSpectateInviteService({
  clock,
  friendsPresenceService,
  rbacGuard,
  spectateInviteEventsPublisher,
  spectateInviteMetrics,
  spectateInviteNotifier,
  spectateInviteRepository,
  spectateInviteRetryPolicy
}) {
  function normalizeFriendUserIds(friendUserIds) {
    if (!Array.isArray(friendUserIds)) {
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, {
        message: 'friendUserIds must be a non-empty array.'
      });
    }

    const normalizedUserIds = [...new Set(
      friendUserIds
        .map((friendUserId) => (typeof friendUserId === 'string' ? friendUserId.trim() : ''))
        .filter(Boolean)
    )];

    if (
      normalizedUserIds.length === 0 ||
      normalizedUserIds.length > SPECTATE_INVITE_LIMITS.maxFriendSelections
    ) {
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, {
        message: 'Provide between 1 and 20 friend user identifiers.'
      });
    }

    return normalizedUserIds;
  }

  function maybeExpireInvite(invite) {
    if (!invite || !isSpectateInviteExpired(invite, clock.now())) {
      return invite;
    }

    return spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
      ...currentInvite,
      lastErrorCode: SPECTATE_INVITE_ERROR_CODES.INVITE_EXPIRED,
      status: SPECTATE_INVITE_STATUS.EXPIRED,
      updatedAt: clock.now().toISOString()
    }));
  }

  function getLatestInvite(matchId, friendUserId) {
    const invite = spectateInviteRepository.findLatestInvite({
      friendUserId,
      matchId
    });

    return invite ? maybeExpireInvite(invite) : null;
  }

  function publishRejectedEvent(matchId, friendUserId, errorCode) {
    publishSpectateInviteEvent({
      eventType: 'spectate_invite.rejected',
      matchId,
      payload: {
        errorCode,
        friendUserId,
        matchId
      },
      spectateInviteEventsPublisher
    });
  }

  function resolveSenderDisplayName(sessionAccountId) {
    try {
      const presenceDisplayName = friendsPresenceService.getPresence(sessionAccountId)?.displayName;
      if (typeof presenceDisplayName === 'string' && presenceDisplayName.trim().length > 0) {
        return presenceDisplayName.trim();
      }
    } catch {
      // fall through
    }

    return 'Registered player';
  }

  function buildFriendResponse(matchId, friendPresence) {
    const latestInvite = getLatestInvite(matchId, friendPresence.userId);
    const activeInviteStatus =
      latestInvite && latestInvite.status !== SPECTATE_INVITE_STATUS.EXPIRED
        ? latestInvite.status
        : null;
    const activeSpectatorSession = spectateInviteRepository.findActiveSpectatorSession({
      matchId,
      spectatorUserId: friendPresence.userId
    });

    return {
      activeInviteStatus,
      displayName: friendPresence.displayName,
      inviteState: resolveInviteState({
        activeInviteStatus,
        alreadySpectating: Boolean(activeSpectatorSession)
      }),
      isOnline: friendPresence.isOnline,
      lastSeenAt: friendPresence.lastSeenAt,
      userId: friendPresence.userId
    };
  }

  function resolveReceivedInviteSenderDisplayName(senderUserId, sessionAccountId) {
    try {
      const matchedFriend = friendsPresenceService
        .listFriends(sessionAccountId)
        .find((friendPresence) => friendPresence.userId === senderUserId);
      if (matchedFriend?.displayName) {
        return matchedFriend.displayName;
      }
    } catch {
      // fall through
    }

    try {
      const presenceDisplayName = friendsPresenceService.getPresence(senderUserId)?.displayName;
      if (typeof presenceDisplayName === 'string' && presenceDisplayName.trim().length > 0) {
        return presenceDisplayName.trim();
      }
    } catch {
      // fall through
    }

    return 'Registered player';
  }

  function validateInviteTarget({ friendPresence, friendUserId, latestInvite, matchId }) {
    if (!friendPresence) {
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.INVALID_REQUEST, {
        message: 'Only friends in your current list can be invited to spectate.'
      });
    }

    if (
      spectateInviteRepository.findActiveSpectatorSession({
        matchId,
        spectatorUserId: friendUserId
      })
    ) {
      publishRejectedEvent(matchId, friendUserId, SPECTATE_INVITE_ERROR_CODES.ALREADY_SPECTATING);
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.ALREADY_SPECTATING);
    }

    if (
      latestInvite &&
      latestInvite.status !== SPECTATE_INVITE_STATUS.EXPIRED &&
      latestInvite.status !== SPECTATE_INVITE_STATUS.FAILED
    ) {
      publishRejectedEvent(matchId, friendUserId, SPECTATE_INVITE_ERROR_CODES.ALREADY_INVITED);
      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.ALREADY_INVITED);
    }
  }

  function deliverInvite(invite, presence) {
    try {
      const delivery = spectateInviteNotifier.notifyInvite({
        invite,
        presence,
        senderDisplayName: resolveSenderDisplayName(invite.senderUserId)
      });
      const deliveredAt = clock.now().toISOString();
      const updatedInvite = spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
        ...currentInvite,
        deliveryChannel: delivery.deliveryChannel,
        deliveryStatus: delivery.deliveryStatus,
        lastErrorCode: null,
        status: resolveSpectateInviteStatusFromDelivery(delivery.deliveryStatus),
        updatedAt: deliveredAt
      }));

      publishSpectateInviteEvent({
        eventType: 'spectate_invite.sent',
        matchId: invite.matchId,
        payload: {
          deliveryStatus: updatedInvite.deliveryStatus,
          expiresAt: updatedInvite.expiresAt,
          friendUserId: updatedInvite.friendUserId,
          inviteId: updatedInvite.inviteId,
          matchId: updatedInvite.matchId,
          senderUserId: updatedInvite.senderUserId
        },
        spectateInviteEventsPublisher
      });
      spectateInviteMetrics.recordDelivery({
        deliveryStatus: updatedInvite.deliveryStatus,
        inviteId: updatedInvite.inviteId,
        matchId: updatedInvite.matchId,
        recordedAt: deliveredAt
      });

      if (updatedInvite.deliveryStatus === SPECTATE_DELIVERY_STATUS.QUEUED) {
        spectateInviteMetrics.recordQueueDepth({
          depth: spectateInviteRepository
            .listMatchInvites(invite.matchId)
            .filter((candidateInvite) => candidateInvite.status === SPECTATE_INVITE_STATUS.QUEUED)
            .length,
          matchId: invite.matchId,
          recordedAt: deliveredAt
        });
      }

      return updatedInvite;
    } catch {
      const failedAt = clock.now().toISOString();
      spectateInviteRepository.updateInvite(invite.inviteId, (currentInvite) => ({
        ...currentInvite,
        deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
        lastErrorCode: SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED,
        status: SPECTATE_INVITE_STATUS.FAILED,
        updatedAt: failedAt
      }));

      publishSpectateInviteEvent({
        eventType: 'spectate_invite.sent',
        matchId: invite.matchId,
        payload: {
          deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
          expiresAt: invite.expiresAt,
          friendUserId: invite.friendUserId,
          inviteId: invite.inviteId,
          matchId: invite.matchId,
          senderUserId: invite.senderUserId
        },
        spectateInviteEventsPublisher
      });
      spectateInviteMetrics.recordDelivery({
        deliveryStatus: SPECTATE_DELIVERY_STATUS.FAILED,
        inviteId: invite.inviteId,
        matchId: invite.matchId,
        recordedAt: failedAt
      });

      throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED, {
        retryAfterSeconds: spectateInviteRetryPolicy.getRetryAfterSeconds(
          SPECTATE_INVITE_ERROR_CODES.DELIVERY_FAILED
        ),
        retryable: true
      });
    }
  }

  return {
    createInvites({ friendUserIds, matchId, sessionAccountId }) {
      rbacGuard.assertCanInviteToSpectate({
        matchId,
        sessionAccountId
      });

      const normalizedFriendUserIds = normalizeFriendUserIds(friendUserIds);
      const friendsById = new Map(
        friendsPresenceService
          .listFriends(sessionAccountId)
          .map((friendPresence) => [friendPresence.userId, friendPresence])
      );
      const validationInputs = normalizedFriendUserIds.map((friendUserId) => {
        const friendPresence = friendsById.get(friendUserId) ?? null;
        const latestInvite = getLatestInvite(matchId, friendUserId);
        validateInviteTarget({
          friendPresence,
          friendUserId,
          latestInvite,
          matchId
        });

        return {
          friendPresence,
          friendUserId,
          latestInvite
        };
      });

      const invites = validationInputs.map(({ friendPresence, friendUserId, latestInvite }) => {
        const createdAt = clock.now().toISOString();
        const invite =
          latestInvite?.status === SPECTATE_INVITE_STATUS.FAILED
            ? spectateInviteRepository.updateInvite(latestInvite.inviteId, (currentInvite) => ({
                ...currentInvite,
                deliveryChannel: resolvePlannedDeliveryChannel(friendPresence),
                deliveryStatus: friendPresence.isOnline
                  ? SPECTATE_DELIVERY_STATUS.DELIVERED
                  : SPECTATE_DELIVERY_STATUS.QUEUED,
                lastErrorCode: null,
                updatedAt: createdAt
              }))
            : spectateInviteRepository.createInvite(
                createSpectateInviteRecord({
                  createdAt,
                  deliveryChannel: resolvePlannedDeliveryChannel(friendPresence),
                  deliveryStatus: friendPresence.isOnline
                    ? SPECTATE_DELIVERY_STATUS.DELIVERED
                    : SPECTATE_DELIVERY_STATUS.QUEUED,
                  friendUserId,
                  matchId,
                  senderUserId: sessionAccountId
                })
              );

        return deliverInvite(invite, friendPresence);
      });

      return {
        invites,
        matchId
      };
    },
    listReceivedInvites({ sessionAccountId }) {
      return spectateInviteRepository
        .listInvitesForFriend(sessionAccountId)
        .map((invite) => maybeExpireInvite(invite))
        .filter(Boolean)
        .filter((invite) =>
          invite.status === SPECTATE_INVITE_STATUS.DELIVERED ||
          invite.status === SPECTATE_INVITE_STATUS.QUEUED
        )
        .sort(
          (left, right) =>
            Date.parse(right.updatedAt ?? right.createdAt) -
            Date.parse(left.updatedAt ?? left.createdAt)
        )
        .map((invite) => ({
          deliveryChannel: invite.deliveryChannel,
          deliveryStatus: invite.deliveryStatus,
          expiresAt: invite.expiresAt,
          inviteId: invite.inviteId,
          matchId: invite.matchId,
          senderDisplayName: resolveReceivedInviteSenderDisplayName(
            invite.senderUserId,
            sessionAccountId
          ),
          senderUserId: invite.senderUserId,
          sentAt: invite.createdAt,
          status: invite.status
        }));
    },
    listInviteableFriends({ matchId, sessionAccountId }) {
      rbacGuard.assertCanInviteToSpectate({
        matchId,
        sessionAccountId
      });

      return friendsPresenceService
        .listFriends(sessionAccountId)
        .map((friendPresence) => buildFriendResponse(matchId, friendPresence));
    }
  };
}
