/* Purpose: Persist and replay retry-safe POST responses for the UC-21 friends endpoints. */
import { toErrorResponse, ApiError } from '../../api/error-handler.js';
import { createFriendsApiError, FRIENDS_ERROR_CODES } from '../../api/errors/friendsErrors.js';

/**
 * Create the friends idempotency service.
 * @param {{
 *   clock: { now: () => Date },
 *   db: import('better-sqlite3').Database
 * }} options
 */
export function createFriendsIdempotencyService({ clock, db }) {
  const findStatement = db.prepare(`
    SELECT
      actor_user_id AS actorUserId,
      operation,
      idempotency_key AS idempotencyKey,
      request_fingerprint AS requestFingerprint,
      response_status AS responseStatus,
      response_body AS responseBody,
      created_at AS createdAt
    FROM friends_idempotency_records
    WHERE actor_user_id = @actorUserId
      AND operation = @operation
      AND idempotency_key = @idempotencyKey
  `);
  const createStatement = db.prepare(`
    INSERT INTO friends_idempotency_records (
      actor_user_id,
      operation,
      idempotency_key,
      request_fingerprint,
      response_status,
      response_body,
      created_at
    ) VALUES (
      @actorUserId,
      @operation,
      @idempotencyKey,
      @requestFingerprint,
      @responseStatus,
      @responseBody,
      @createdAt
    )
  `);

  function readRecord(actorUserId, idempotencyKey, operation) {
    return findStatement.get({
      actorUserId,
      idempotencyKey,
      operation
    }) ?? null;
  }

  function writeRecord({
    actorUserId,
    body,
    idempotencyKey,
    operation,
    requestFingerprint,
    status
  }) {
    createStatement.run({
      actorUserId,
      createdAt: clock.now().toISOString(),
      idempotencyKey,
      operation,
      requestFingerprint,
      responseBody: JSON.stringify(body),
      responseStatus: status
    });
  }

  return {
    replayOrExecute({ actorUserId, execute, idempotencyKey, operation, requestFingerprint }) {
      if (!idempotencyKey) {
        return execute();
      }

      const existingRecord = readRecord(actorUserId, idempotencyKey, operation);
      if (existingRecord) {
        if (existingRecord.requestFingerprint !== requestFingerprint) {
          throw createFriendsApiError({
            code: FRIENDS_ERROR_CODES.INVALID_REQUEST,
            message: 'The Idempotency-Key was already used for a different friends request.',
            status: 409
          });
        }

        return {
          body: JSON.parse(existingRecord.responseBody),
          status: existingRecord.responseStatus
        };
      }

      try {
        const response = execute();
        writeRecord({
          actorUserId,
          body: response.body,
          idempotencyKey,
          operation,
          requestFingerprint,
          status: response.status
        });
        return response;
      } catch (error) {
        if (!(error instanceof ApiError)) {
          throw error;
        }

        const response = toErrorResponse(error);
        writeRecord({
          actorUserId,
          body: response.body,
          idempotencyKey,
          operation,
          requestFingerprint,
          status: response.status
        });
        return response;
      }
    }
  };
}

