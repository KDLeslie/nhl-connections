/* Purpose: Lazily expire stale pending friend requests and publish UC-21 expiry events. */
import { publishFriendsEvent } from '../../realtime/friendsEvents.js';

/**
 * Create the friend-request expiry worker.
 * @param {{
 *   clock: { now: () => Date },
 *   friendRequestRepository: ReturnType<import('./friendRequestRepository.js').createFriendRequestRepository>,
 *   friendsEventsPublisher?: ReturnType<import('../../realtime/friendsEvents.js').createFriendsEventsPublisher> | null,
 *   friendsMetrics?: ReturnType<import('./friendsMetrics.js').createFriendsMetrics> | null
 * }} options
 */
export function createFriendRequestExpiryWorker({
  clock,
  friendRequestRepository,
  friendsEventsPublisher = null,
  friendsMetrics = null
}) {
  return {
    expirePendingRequests() {
      const expiredRequests = friendRequestRepository.expirePendingRequests(clock.now().toISOString());

      if (expiredRequests.length > 0) {
        friendsMetrics?.recordRequestExpired(expiredRequests.length);
      }

      for (const request of expiredRequests) {
        publishFriendsEvent({
          eventType: 'friends.request.expired',
          friendsEventsPublisher,
          payload: {
            expiresAt: request.expiresAt,
            recipientUserId: request.recipientUserId,
            requestId: request.requestId,
            requesterUserId: request.requesterUserId
          },
          userIds: [request.requesterUserId, request.recipientUserId]
        });
      }

      return expiredRequests;
    }
  };
}

