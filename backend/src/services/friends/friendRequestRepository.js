/* Purpose: Persist and query friend-request lifecycle state in SQLite for UC-21. */
import { createFriendRequest, FRIEND_REQUEST_STATUS } from '../../models/FriendRequest.js';

function hydrateRequest(row) {
  return row ?? null;
}

/**
 * Create the friend-request repository.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createFriendRequestRepository({ db }) {
  const createStatement = db.prepare(`
    INSERT INTO friend_requests (
      request_id,
      requester_user_id,
      recipient_user_id,
      status,
      created_at,
      expires_at,
      updated_at
    ) VALUES (
      @requestId,
      @requesterUserId,
      @recipientUserId,
      @status,
      @createdAt,
      @expiresAt,
      @updatedAt
    )
  `);
  const findByIdStatement = db.prepare(`
    SELECT
      request_id AS requestId,
      requester_user_id AS requesterUserId,
      recipient_user_id AS recipientUserId,
      status,
      created_at AS createdAt,
      expires_at AS expiresAt,
      updated_at AS updatedAt
    FROM friend_requests
    WHERE request_id = ?
  `);
  const findPendingBetweenUsersStatement = db.prepare(`
    SELECT
      request_id AS requestId,
      requester_user_id AS requesterUserId,
      recipient_user_id AS recipientUserId,
      status,
      created_at AS createdAt,
      expires_at AS expiresAt,
      updated_at AS updatedAt
    FROM friend_requests
    WHERE status = @status
      AND (
        (requester_user_id = @leftUserId AND recipient_user_id = @rightUserId)
        OR
        (requester_user_id = @rightUserId AND recipient_user_id = @leftUserId)
      )
    ORDER BY created_at DESC, request_id DESC
    LIMIT 1
  `);
  const listIncomingPendingStatement = db.prepare(`
    SELECT
      request_id AS requestId,
      requester_user_id AS requesterUserId,
      recipient_user_id AS recipientUserId,
      status,
      created_at AS createdAt,
      expires_at AS expiresAt,
      updated_at AS updatedAt
    FROM friend_requests
    WHERE recipient_user_id = ? AND status = ?
    ORDER BY created_at DESC, request_id DESC
  `);
  const listOutgoingPendingStatement = db.prepare(`
    SELECT
      request_id AS requestId,
      requester_user_id AS requesterUserId,
      recipient_user_id AS recipientUserId,
      status,
      created_at AS createdAt,
      expires_at AS expiresAt,
      updated_at AS updatedAt
    FROM friend_requests
    WHERE requester_user_id = ? AND status = ?
    ORDER BY created_at DESC, request_id DESC
  `);
  const listExpiredPendingStatement = db.prepare(`
    SELECT
      request_id AS requestId,
      requester_user_id AS requesterUserId,
      recipient_user_id AS recipientUserId,
      status,
      created_at AS createdAt,
      expires_at AS expiresAt,
      updated_at AS updatedAt
    FROM friend_requests
    WHERE status = @status AND expires_at <= @nowIso
    ORDER BY expires_at ASC, request_id ASC
  `);
  const updateStatusStatement = db.prepare(`
    UPDATE friend_requests
    SET
      status = @status,
      updated_at = @updatedAt
    WHERE request_id = @requestId
  `);

  return {
    create(friendRequest) {
      const normalizedRequest = createFriendRequest(friendRequest);
      createStatement.run(normalizedRequest);
      return this.findById(normalizedRequest.requestId);
    },
    expirePendingRequests(nowIso) {
      const expiredRequests = listExpiredPendingStatement.all({
        nowIso,
        status: FRIEND_REQUEST_STATUS.PENDING
      });

      return expiredRequests.map((request) =>
        this.updateStatus({
          requestId: request.requestId,
          status: FRIEND_REQUEST_STATUS.EXPIRED,
          updatedAt: nowIso
        })
      );
    },
    findById(requestId) {
      return hydrateRequest(findByIdStatement.get(requestId));
    },
    findPendingBetweenUsers(leftUserId, rightUserId) {
      return hydrateRequest(
        findPendingBetweenUsersStatement.get({
          leftUserId,
          rightUserId,
          status: FRIEND_REQUEST_STATUS.PENDING
        })
      );
    },
    listIncomingPending(userId) {
      return listIncomingPendingStatement
        .all(userId, FRIEND_REQUEST_STATUS.PENDING)
        .map(hydrateRequest);
    },
    listOutgoingPending(userId) {
      return listOutgoingPendingStatement
        .all(userId, FRIEND_REQUEST_STATUS.PENDING)
        .map(hydrateRequest);
    },
    updateStatus({ requestId, status, updatedAt }) {
      updateStatusStatement.run({
        requestId,
        status,
        updatedAt
      });
      return this.findById(requestId);
    }
  };
}

