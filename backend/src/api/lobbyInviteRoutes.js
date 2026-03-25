/* Purpose: Register UC-19 lobby-friend invite endpoints for friend listing, invite creation, and invite acceptance. */
import express from 'express';
import { ROLES } from '../security/roles.js';

function toFriendResponse(friend) {
  return {
    activeInviteStatus: friend.activeInviteStatus,
    displayName: friend.displayName,
    inviteState: friend.inviteState,
    lastSeenAt: friend.lastSeenAt,
    onlineStatus: friend.onlineStatus,
    playerId: friend.playerId
  };
}

function toInviteStatusResponse(invite) {
  const mostRecentDelivery = [...invite.deliveries].reverse()[0] ?? null;

  return {
    ...(mostRecentDelivery ? { deliveryChannel: mostRecentDelivery.channel } : {}),
    expiresAt: invite.expiresAt,
    friendId: invite.friendPlayerId,
    inviteId: invite.inviteId,
    status: invite.status
  };
}

function toReceivedInviteResponse(invite) {
  return {
    expiresAt: invite.expiresAt,
    inviteCode: invite.inviteCode,
    inviteId: invite.inviteId,
    inviteLink: invite.inviteLink,
    inviterDisplayName: invite.inviterDisplayName,
    lobbyId: invite.lobbyId,
    message: invite.message,
    opensAsSpectator: invite.opensAsSpectator === true,
    reservationExpiresAt: invite.reservationExpiresAt,
    sentAt: invite.sentAt,
    status: invite.status
  };
}

/**
 * Create the lobby-invite router.
 * @param {{
 *   lobbyInviteService: ReturnType<import('../services/lobbyInviteService.js').createLobbyInviteService>,
 *   lobbyRateLimitMiddleware: ReturnType<import('./middleware/lobbyRateLimit.js').createLobbyRateLimitMiddleware>,
 *   requireRole: ReturnType<import('./middleware/requireRole.js').createRequireRole>
 * }} options
 */
export function createLobbyInviteRouter({
  lobbyInviteService,
  lobbyRateLimitMiddleware,
  requireRole
}) {
  const router = express.Router();
  const requireRegisteredPlayer = requireRole.requireRole(ROLES.REGISTERED_USER);
  const mutationRateLimit = lobbyRateLimitMiddleware.limitBySession();

  router.get('/lobby-invites/received', requireRegisteredPlayer, (request, response, next) => {
    try {
      const invites = lobbyInviteService.listReceivedInvites({
        sessionAccountId: request.authenticatedSession.accountId
      });
      response.status(200).json({
        invites: invites.map(toReceivedInviteResponse)
      });
    } catch (error) {
      next(error);
    }
  });

  router.get(
    '/lobbies/:lobbyId/friends',
    requireRegisteredPlayer,
    (request, response, next) => {
      try {
        const friends = lobbyInviteService.listFriends({
          lobbyId: request.params.lobbyId,
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(200).json({
          friends: friends.map(toFriendResponse),
          lobbyId: request.params.lobbyId
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/lobbies/:lobbyId/invites',
    requireRegisteredPlayer,
    mutationRateLimit,
    (request, response, next) => {
      try {
        const result = lobbyInviteService.createInvites({
          friendIds: request.body?.friendIds,
          lobbyId: request.params.lobbyId,
          message: request.body?.message,
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(201).json({
          invites: result.invites.map(toInviteStatusResponse),
          lobbyId: result.lobbyId
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/lobbies/:lobbyId/invites/:inviteId/accept',
    requireRegisteredPlayer,
    mutationRateLimit,
    (request, response, next) => {
      try {
        const result = lobbyInviteService.acceptInvite({
          inviteId: request.params.inviteId,
          lobbyId: request.params.lobbyId,
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
