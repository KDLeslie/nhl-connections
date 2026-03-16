/* Purpose: Persist and query friendship pairs in SQLite for the UC-21 friends list. */
import { createFriendship, normalizeFriendPair } from '../../models/Friendship.js';

function hydrateFriendship(row) {
  return row ?? null;
}

/**
 * Create the friendship repository.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createFriendshipRepository({ db }) {
  const createStatement = db.prepare(`
    INSERT OR IGNORE INTO friendships (
      friendship_id,
      user_id_a,
      user_id_b,
      created_at
    ) VALUES (
      @friendshipId,
      @userIdA,
      @userIdB,
      @createdAt
    )
  `);
  const deleteStatement = db.prepare(`
    DELETE FROM friendships
    WHERE user_id_a = @userIdA AND user_id_b = @userIdB
  `);
  const findByUsersStatement = db.prepare(`
    SELECT
      friendship_id AS friendshipId,
      user_id_a AS userIdA,
      user_id_b AS userIdB,
      created_at AS createdAt
    FROM friendships
    WHERE user_id_a = @userIdA AND user_id_b = @userIdB
  `);
  const countByUserStatement = db.prepare(`
    SELECT COUNT(*) AS count
    FROM friendships
    WHERE user_id_a = ? OR user_id_b = ?
  `);
  const listByUserStatement = db.prepare(`
    SELECT
      friendship_id AS friendshipId,
      user_id_a AS userIdA,
      user_id_b AS userIdB,
      created_at AS createdAt
    FROM friendships
    WHERE user_id_a = ? OR user_id_b = ?
    ORDER BY created_at ASC, friendship_id ASC
  `);
  const listFriendIdsByUserStatement = db.prepare(`
    SELECT
      CASE
        WHEN user_id_a = @userId THEN user_id_b
        ELSE user_id_a
      END AS friendUserId
    FROM friendships
    WHERE user_id_a = @userId OR user_id_b = @userId
    ORDER BY friendUserId ASC
  `);

  return {
    countByUser(userId) {
      return countByUserStatement.get(userId, userId).count;
    },
    create(friendship) {
      const normalizedFriendship = createFriendship(friendship);
      createStatement.run(normalizedFriendship);
      return this.findByUsers(normalizedFriendship.userIdA, normalizedFriendship.userIdB);
    },
    deleteByUsers(leftUserId, rightUserId) {
      const normalizedPair = normalizeFriendPair(leftUserId, rightUserId);
      return deleteStatement.run(normalizedPair).changes > 0;
    },
    findByUsers(leftUserId, rightUserId) {
      const normalizedPair = normalizeFriendPair(leftUserId, rightUserId);
      return hydrateFriendship(findByUsersStatement.get(normalizedPair));
    },
    listByUser(userId) {
      return listByUserStatement.all(userId, userId).map(hydrateFriendship);
    },
    listFriendIdsByUser(userId) {
      return listFriendIdsByUserStatement.all({
        userId
      }).map((row) => row.friendUserId);
    }
  };
}

