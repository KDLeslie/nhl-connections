/* Purpose: Accept and decline pending friend requests for the UC-21 request inbox flow. */
import { createFriendship } from '../../models/Friendship.js';
import { FRIEND_REQUEST_STATUS, isFriendRequestExpired } from '../../models/FriendRequest.js';
import {
  createFriendsApiError,
  createFriendsUnavailableError,
  FRIENDS_ERROR_CODES
} from '../../api/errors/friendsErrors.js';
import { publishFriendsEvent } from '../../realtime/friendsEvents.js';

/**
 * Create the friend-request response service.
 * @param {{
 *   clock: { now: () => Date },
 *   friendRequestExpiryWorker: ReturnType<import('./friendRequestExpiryWorker.js').createFriendRequestExpiryWorker>,
 *   friendRequestNotifier?: ReturnType<import('../../notifications/friendRequestNotifier.js').createFriendRequestNotifier> | null,
 *   friendRequestRepository: ReturnType<import('./friendRequestRepository.js').createFriendRequestRepository>,
 *   friendshipRepository: ReturnType<import('./friendshipRepository.js').createFriendshipRepository>,
 *   friendsEventsPublisher?: ReturnType<import('../../realtime/friendsEvents.js').createFriendsEventsPublisher> | null,
 *   friendsLimitPolicy: ReturnType<import('./friendsLimitPolicy.js').createFriendsLimitPolicy>,
 *   friendsMetrics?: ReturnType<import('./friendsMetrics.js').createFriendsMetrics> | null,
 *   playerAccountModel: ReturnType<import('../../models/player-account.js').createPlayerAccountModel>,
 *   testControls?: { friendsServiceFailuresRemaining?: number }
 * }} options
 */
export function createFriendRequestResponseService({
  clock,
  friendRequestExpiryWorker,
  friendRequestNotifier = null,
  friendRequestRepository,
  friendshipRepository,
  friendsEventsPublisher = null,
  friendsLimitPolicy,
  friendsMetrics = null,
  playerAccountModel,
  testControls = {}
}) {
  function maybeFailService() {
    if (Number(testControls.friendsServiceFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.friendsServiceFailuresRemaining -= 1;
    throw createFriendsUnavailableError();
  }

  function publishListUpdate(userId) {
    publishFriendsEvent({
      eventType: 'friends.list.updated',
      friendsEventsPublisher,
      payload: {
        friendIds: friendshipRepository.listFriendIdsByUser(userId),
        updatedAt: clock.now().toISOString(),
        userId
      },
      userIds: [userId]
    });
  }

  function getRequestForRecipient(requestId, sessionAccountId) {
    friendRequestExpiryWorker.expirePendingRequests();
    const request = friendRequestRepository.findById(requestId);
    if (!request || request.recipientUserId !== sessionAccountId) {
      throw createFriendsApiError({
        code: FRIENDS_ERROR_CODES.REQUEST_NOT_FOUND,
        message: 'Friend request not found.',
        status: 404
      });
    }

    if (
      request.status === FRIEND_REQUEST_STATUS.EXPIRED ||
      isFriendRequestExpired(request, clock.now())
    ) {
      if (request.status === FRIEND_REQUEST_STATUS.PENDING) {
        friendRequestRepository.updateStatus({
          requestId: request.requestId,
          status: FRIEND_REQUEST_STATUS.EXPIRED,
          updatedAt: clock.now().toISOString()
        });
      }

      throw createFriendsApiError({
        code: FRIENDS_ERROR_CODES.REQUEST_EXPIRED,
        message: 'That friend request has expired.',
        status: 409
      });
    }

    return request;
  }

  return {
    acceptRequest({ requestId, sessionAccountId }) {
      maybeFailService();
      const request = getRequestForRecipient(requestId, sessionAccountId);

      if (request.status === FRIEND_REQUEST_STATUS.ACCEPTED) {
        return friendshipRepository.findByUsers(
          request.requesterUserId,
          request.recipientUserId
        );
      }

      if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.INVALID_REQUEST,
          message: 'Only pending friend requests can be accepted.',
          status: 409
        });
      }

      friendsLimitPolicy.assertCanCreateFriendship({
        leftCount: friendshipRepository.countByUser(request.requesterUserId),
        rightCount: friendshipRepository.countByUser(request.recipientUserId)
      });

      const friendship =
        friendshipRepository.findByUsers(request.requesterUserId, request.recipientUserId) ??
        friendshipRepository.create(
          createFriendship({
            createdAt: clock.now().toISOString(),
            userIdA: request.requesterUserId,
            userIdB: request.recipientUserId
          })
        );
      friendRequestRepository.updateStatus({
        requestId,
        status: FRIEND_REQUEST_STATUS.ACCEPTED,
        updatedAt: friendship.createdAt
      });

      publishFriendsEvent({
        eventType: 'friends.request.accepted',
        friendsEventsPublisher,
        payload: {
          createdAt: friendship.createdAt,
          requestId: request.requestId,
          userIdA: friendship.userIdA,
          userIdB: friendship.userIdB
        },
        userIds: [request.requesterUserId, request.recipientUserId]
      });
      publishListUpdate(request.requesterUserId);
      publishListUpdate(request.recipientUserId);
      friendsMetrics?.recordRequestAccepted();

      return friendship;
    },
    declineRequest({ requestId, sessionAccountId }) {
      maybeFailService();
      const request = getRequestForRecipient(requestId, sessionAccountId);

      if (request.status === FRIEND_REQUEST_STATUS.DECLINED) {
        return request;
      }

      if (request.status !== FRIEND_REQUEST_STATUS.PENDING) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.INVALID_REQUEST,
          message: 'Only pending friend requests can be declined.',
          status: 409
        });
      }

      const declinedAt = clock.now().toISOString();
      const declinedRequest = friendRequestRepository.updateStatus({
        requestId,
        status: FRIEND_REQUEST_STATUS.DECLINED,
        updatedAt: declinedAt
      });
      const recipientAccount = playerAccountModel.findById(request.recipientUserId);

      publishFriendsEvent({
        eventType: 'friends.request.declined',
        friendsEventsPublisher,
        payload: {
          declinedAt,
          recipientUserId: declinedRequest.recipientUserId,
          requestId: declinedRequest.requestId,
          requesterUserId: declinedRequest.requesterUserId
        },
        userIds: [request.requesterUserId, request.recipientUserId]
      });
      friendRequestNotifier?.notifyRequestDeclined({
        declinedAt,
        recipientUserId: declinedRequest.recipientUserId,
        recipientUsername: recipientAccount?.username ?? declinedRequest.recipientUserId,
        requestId: declinedRequest.requestId,
        requesterUserId: declinedRequest.requesterUserId
      });
      friendsMetrics?.recordRequestDeclined();

      return declinedRequest;
    }
  };
}

