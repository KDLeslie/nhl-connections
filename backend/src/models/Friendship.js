/* Purpose: Normalize friendship records and canonical pair ordering for UC-21. */
import { randomUUID } from 'node:crypto';

/**
 * Return a stable user-pair ordering for friendship persistence.
 * @param {string} leftUserId
 * @param {string} rightUserId
 */
export function normalizeFriendPair(leftUserId, rightUserId) {
  const [userIdA, userIdB] = [String(leftUserId), String(rightUserId)].sort((left, right) =>
    left.localeCompare(right)
  );

  if (userIdA === userIdB) {
    throw new Error('Friendship pairs must reference two distinct users.');
  }

  return {
    userIdA,
    userIdB
  };
}

/**
 * Create a stable friendship record.
 * @param {{
 *   createdAt?: string,
 *   friendshipId?: string,
 *   userIdA: string,
 *   userIdB: string
 * }} options
 */
export function createFriendship({
  createdAt = new Date().toISOString(),
  friendshipId = randomUUID(),
  userIdA,
  userIdB
}) {
  const normalizedPair = normalizeFriendPair(userIdA, userIdB);
  return {
    createdAt,
    friendshipId,
    ...normalizedPair
  };
}

