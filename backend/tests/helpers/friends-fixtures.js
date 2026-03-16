/* Purpose: Seed deterministic friendship and friend-request state for UC-21 and friend-aware UC-19 tests. */
import { createFriendRequest } from '../../src/models/FriendRequest.js';
import { createFriendship } from '../../src/models/Friendship.js';

/**
 * Seed a friendship into the current test app context.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   createdAt?: string,
 *   friendshipId?: string,
 *   userIdA: string,
 *   userIdB: string
 * }} options
 */
export function seedFriendship(context, options) {
  return context.models.friendshipRepository.create(
    createFriendship({
      createdAt: options.createdAt ?? '2026-03-15T18:00:00.000Z',
      friendshipId: options.friendshipId,
      userIdA: options.userIdA,
      userIdB: options.userIdB
    })
  );
}

/**
 * Seed a friend request into the current test app context.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   createdAt?: string,
 *   expiresAt?: string,
 *   recipientUserId: string,
 *   requestId?: string,
 *   requesterUserId: string,
 *   status?: string,
 *   updatedAt?: string
 * }} options
 */
export function seedFriendRequest(context, options) {
  return context.models.friendRequestRepository.create(
    createFriendRequest({
      createdAt: options.createdAt,
      expiresAt: options.expiresAt,
      recipientUserId: options.recipientUserId,
      requestId: options.requestId,
      requesterUserId: options.requesterUserId,
      status: options.status,
      updatedAt: options.updatedAt
    })
  );
}
