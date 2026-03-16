/* Purpose: Remove existing friendships and publish synchronized list updates for UC-21. */
import {
  createFriendsApiError,
  createFriendsUnavailableError,
  FRIENDS_ERROR_CODES
} from '../../api/errors/friendsErrors.js';
import { publishFriendsEvent } from '../../realtime/friendsEvents.js';

/**
 * Create the friend-remove service.
 * @param {{
 *   clock: { now: () => Date },
 *   friendshipRepository: ReturnType<import('./friendshipRepository.js').createFriendshipRepository>,
 *   friendsEventsPublisher?: ReturnType<import('../../realtime/friendsEvents.js').createFriendsEventsPublisher> | null,
 *   friendsMetrics?: ReturnType<import('./friendsMetrics.js').createFriendsMetrics> | null,
 *   testControls?: { friendsServiceFailuresRemaining?: number }
 * }} options
 */
export function createFriendRemoveService({
  clock,
  friendshipRepository,
  friendsEventsPublisher = null,
  friendsMetrics = null,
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

  return {
    removeFriend({ friendUserId, sessionAccountId }) {
      maybeFailService();
      const wasRemoved = friendshipRepository.deleteByUsers(sessionAccountId, friendUserId);

      if (!wasRemoved) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.NOT_FRIENDS,
          message: 'That player is not in your friends list.',
          status: 404
        });
      }

      publishListUpdate(sessionAccountId);
      publishListUpdate(friendUserId);
      friendsMetrics?.recordFriendRemoved();

      return {
        removed: true
      };
    }
  };
}

