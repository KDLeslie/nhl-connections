/* Purpose: Register UC-20 spectate invite endpoints for friend listing, invite creation, and invite acceptance. */
import express from 'express';
import { ROLES } from '../../security/roles.js';

function toFriendResponse(friend) {
  return {
    activeInviteStatus: friend.activeInviteStatus,
    displayName: friend.displayName,
    inviteState: friend.inviteState,
    isOnline: friend.isOnline,
    lastSeenAt: friend.lastSeenAt,
    userId: friend.userId
  };
}

function toInviteResponse(invite) {
  return {
    deliveryChannel: invite.deliveryChannel,
    deliveryStatus: invite.deliveryStatus,
    expiresAt: invite.expiresAt,
    friendUserId: invite.friendUserId,
    inviteId: invite.inviteId,
    matchId: invite.matchId,
    senderUserId: invite.senderUserId,
    status: invite.status
  };
}

function toReceivedInviteResponse(invite) {
  return {
    deliveryChannel: invite.deliveryChannel,
    deliveryStatus: invite.deliveryStatus,
    expiresAt: invite.expiresAt,
    inviteId: invite.inviteId,
    matchId: invite.matchId,
    senderDisplayName: invite.senderDisplayName,
    senderUserId: invite.senderUserId,
    sentAt: invite.sentAt,
    status: invite.status
  };
}

/**
 * Create the spectate invite router.
 * @param {{
 *   requireRole: ReturnType<import('../middleware/requireRole.js').createRequireRole>,
 *   spectateInviteAcceptanceService: ReturnType<import('../../services/spectate/spectateInviteAcceptanceService.js').createSpectateInviteAcceptanceService>,
 *   spectateInviteService: ReturnType<import('../../services/spectate/spectateInviteService.js').createSpectateInviteService>
 * }} options
 */
export function createSpectateInviteRouter({
  requireRole,
  spectateInviteAcceptanceService,
  spectateInviteService
}) {
  const router = express.Router();
  const requireRegisteredUser = requireRole.requireRole(ROLES.REGISTERED_USER, {
    forbiddenMessage: 'Only registered players can manage spectate invites.',
    unauthorizedMessage: 'You must log in before managing spectate invites.'
  });

  router.get(
    '/matches/:matchId/spectate-friends',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        const friends = spectateInviteService.listInviteableFriends({
          matchId: request.params.matchId,
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(200).json({
          friends: friends.map(toFriendResponse),
          matchId: request.params.matchId
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.get(
    '/spectate-invites',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        const invites = spectateInviteService.listReceivedInvites({
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(200).json({
          invites: invites.map(toReceivedInviteResponse)
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/matches/:matchId/spectate-invites',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        const result = spectateInviteService.createInvites({
          friendUserIds: request.body?.friendUserIds,
          matchId: request.params.matchId,
          sessionAccountId: request.authenticatedSession.accountId
        });
        response.status(200).json({
          invites: result.invites.map(toInviteResponse),
          matchId: result.matchId
        });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/matches/:matchId/spectate-invites/:inviteId/accept',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        response.status(200).json(
          spectateInviteAcceptanceService.acceptInvite({
            inviteId: request.params.inviteId,
            matchId: request.params.matchId,
            sessionAccountId: request.authenticatedSession.accountId
          })
        );
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
