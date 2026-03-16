/* Purpose: Expose the UC-21 friends list, search, request, and removal endpoints. */
import express from 'express';
import { ROLES } from '../../security/roles.js';

function getIdempotencyKey(request) {
  const rawIdempotencyKey = request.headers['idempotency-key'];
  return typeof rawIdempotencyKey === 'string' && rawIdempotencyKey.trim().length > 0
    ? rawIdempotencyKey.trim()
    : null;
}

function toRequestFingerprint(value) {
  return JSON.stringify(value);
}

/**
 * Create the friends router.
 * @param {{
 *   friendRemoveService: ReturnType<import('../../services/friends/friendRemoveService.js').createFriendRemoveService>,
 *   friendRequestResponseService: ReturnType<import('../../services/friends/friendRequestResponseService.js').createFriendRequestResponseService>,
 *   friendRequestService: ReturnType<import('../../services/friends/friendRequestService.js').createFriendRequestService>,
 *   friendSearchService: ReturnType<import('../../services/friends/friendSearchService.js').createFriendSearchService>,
 *   friendsIdempotencyService: ReturnType<import('../../services/friends/friendsIdempotencyService.js').createFriendsIdempotencyService>,
 *   friendsListService: ReturnType<import('../../services/friends/friendsListService.js').createFriendsListService>,
 *   requireRole: ReturnType<import('../middleware/requireRole.js').createRequireRole>
 * }} options
 */
export function createFriendsRouter({
  friendRemoveService,
  friendRequestResponseService,
  friendRequestService,
  friendSearchService,
  friendsIdempotencyService,
  friendsListService,
  requireRole
}) {
  const router = express.Router();
  const requireRegisteredUser = requireRole.requireRole(ROLES.REGISTERED_USER, {
    forbiddenMessage: 'Only registered players can manage friends.',
    unauthorizedMessage: 'You must log in before managing friends.'
  });

  router.get('/friends', requireRegisteredUser, (request, response, next) => {
    try {
      response.status(200).json(
        friendsListService.getSummary({
          sessionAccountId: request.authenticatedSession.accountId
        })
      );
    } catch (error) {
      next(error);
    }
  });

  router.get('/friends/search', requireRegisteredUser, (request, response, next) => {
    try {
      response.status(200).json(
        friendSearchService.search({
          query: request.query.q,
          sessionAccountId: request.authenticatedSession.accountId
        })
      );
    } catch (error) {
      next(error);
    }
  });

  router.post('/friends/requests', requireRegisteredUser, (request, response, next) => {
    try {
      const result = friendsIdempotencyService.replayOrExecute({
        actorUserId: request.authenticatedSession.accountId,
        execute: () => ({
          body: friendRequestService.createRequest({
            sessionAccountId: request.authenticatedSession.accountId,
            username: request.body?.username
          }),
          status: 201
        }),
        idempotencyKey: getIdempotencyKey(request),
        operation: 'friend_request_create',
        requestFingerprint: toRequestFingerprint({
          username: request.body?.username
        })
      });

      response.status(result.status).json(result.body);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/friends/requests/:requestId/accept',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        const result = friendsIdempotencyService.replayOrExecute({
          actorUserId: request.authenticatedSession.accountId,
          execute: () => ({
            body: friendRequestResponseService.acceptRequest({
              requestId: request.params.requestId,
              sessionAccountId: request.authenticatedSession.accountId
            }),
            status: 200
          }),
          idempotencyKey: getIdempotencyKey(request),
          operation: 'friend_request_accept',
          requestFingerprint: toRequestFingerprint({
            requestId: request.params.requestId
          })
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/friends/requests/:requestId/decline',
    requireRegisteredUser,
    (request, response, next) => {
      try {
        const result = friendsIdempotencyService.replayOrExecute({
          actorUserId: request.authenticatedSession.accountId,
          execute: () => ({
            body: friendRequestResponseService.declineRequest({
              requestId: request.params.requestId,
              sessionAccountId: request.authenticatedSession.accountId
            }),
            status: 200
          }),
          idempotencyKey: getIdempotencyKey(request),
          operation: 'friend_request_decline',
          requestFingerprint: toRequestFingerprint({
            requestId: request.params.requestId
          })
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  );

  router.delete('/friends/:friendUserId', requireRegisteredUser, (request, response, next) => {
    try {
      response.status(200).json(
        friendRemoveService.removeFriend({
          friendUserId: request.params.friendUserId,
          sessionAccountId: request.authenticatedSession.accountId
        })
      );
    } catch (error) {
      next(error);
    }
  });

  return router;
}
