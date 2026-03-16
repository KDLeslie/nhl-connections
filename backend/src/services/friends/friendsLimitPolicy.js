/* Purpose: Enforce the UC-21 maximum-friends policy before new friendships are created. */
import { createFriendsApiError, FRIENDS_ERROR_CODES } from '../../api/errors/friendsErrors.js';

export const DEFAULT_MAX_FRIENDS = 500;

/**
 * Create the friends limit policy.
 * @param {{ maxFriends?: number }} [options]
 */
export function createFriendsLimitPolicy({ maxFriends = DEFAULT_MAX_FRIENDS } = {}) {
  return {
    assertCanCreateFriendship({ leftCount, rightCount }) {
      if (leftCount >= maxFriends || rightCount >= maxFriends) {
        throw createFriendsApiError({
          code: FRIENDS_ERROR_CODES.MAX_FRIENDS_REACHED,
          message: `Friends lists are limited to ${maxFriends} players.`,
          status: 409
        });
      }
    }
  };
}

