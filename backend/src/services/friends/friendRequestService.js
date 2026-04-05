/* Purpose: Validate and create friend requests for the UC-21 add-friend flow. */
import { createFriendRequest } from '../../models/FriendRequest.js';
import {
  createFriendsApiError,
  createFriendsUnavailableError,
  FRIENDS_ERROR_CODES
} from '../../api/errors/friendsErrors.js';
import { publishFriendsEvent } from '../../realtime/friendsEvents.js';

function isActiveRegisteredAccount(account) {
  return account?.role === 'registered_user' && account?.status === 'active';
}

/**
 * Create the friend-request service.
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
export function createFriendRequestService({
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

  return {
    createRequest({ sessionAccountId, username }) {
      maybeFailService();
      friendRequestExpiryWorker.expirePendingRequests();

      const normalizedUsername = String(username ?? '').trim();
      if (!normalizedUsername) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.INVALID_REQUEST,
          message: 'A username is required before sending a friend request.',
          status: 400
        });
      }

      const requesterAccount = playerAccountModel.findById(sessionAccountId);
      const recipientAccount = playerAccountModel.findByUsername(normalizedUsername);

      if (!isActiveRegisteredAccount(recipientAccount)) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.USER_NOT_FOUND,
          message: 'User not found.',
          status: 404
        });
      }

      if (recipientAccount.accountId === sessionAccountId) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.SELF_ADD_NOT_ALLOWED,
          message: 'You cannot add yourself as a friend.',
          status: 409
        });
      }

      if (friendshipRepository.findByUsers(sessionAccountId, recipientAccount.accountId)) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.ALREADY_FRIENDS,
          message: 'Already friends.',
          status: 409
        });
      }

      friendsLimitPolicy.assertCanCreateFriendship({
        leftCount: friendshipRepository.countByUser(sessionAccountId),
        rightCount: friendshipRepository.countByUser(recipientAccount.accountId)
      });

      const existingPendingRequest = friendRequestRepository.findPendingBetweenUsers(
        sessionAccountId,
        recipientAccount.accountId
      );
      if (existingPendingRequest) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.DUPLICATE_REQUEST,
          message: 'A pending friend request already exists for this player pair.',
          status: 409
        });
      }

      const request = friendRequestRepository.create(
        createFriendRequest({
          createdAt: clock.now().toISOString(),
          recipientUserId: recipientAccount.accountId,
          requesterUserId: sessionAccountId
        })
      );

      publishFriendsEvent({
        eventType: 'friends.request.sent',
        friendsEventsPublisher,
        payload: {
          expiresAt: request.expiresAt,
          recipientUserId: request.recipientUserId,
          requestId: request.requestId,
          requesterUserId: request.requesterUserId,
          status: request.status
        },
        userIds: [request.requesterUserId, request.recipientUserId]
      });
      friendRequestNotifier?.notifyRequestReceived({
        expiresAt: request.expiresAt,
        recipientUserId: request.recipientUserId,
        requestId: request.requestId,
        requesterUserId: request.requesterUserId,
        requesterUsername: requesterAccount?.username ?? request.requesterUserId
      });
      friendsMetrics?.recordRequestCreated();

      return request;
    }
  };
}

