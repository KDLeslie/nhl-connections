/* Purpose: Persist UC-24 send idempotency records for deterministic duplicate suppression. */
import { createSendIdempotencyRecord } from '../../models/directMessages/SendIdempotencyRecord.js';

function hydrateRecord(row) {
  return row ? createSendIdempotencyRecord(row) : null;
}

/**
 * Create the direct-message idempotency repository.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createSendIdempotencyRepository({ db }) {
  const findActiveRecordStatement = db.prepare(`
    SELECT
      sender_id AS senderId,
      recipient_id AS recipientId,
      client_message_id AS clientMessageId,
      thread_id AS threadId,
      first_accepted_message_id AS firstAcceptedMessageId,
      first_accepted_at AS firstAcceptedAt,
      dedupe_window_ends_at AS dedupeWindowEndsAt,
      request_hash AS requestHash
    FROM direct_message_idempotency_records
    WHERE sender_id = @senderId
      AND recipient_id = @recipientId
      AND client_message_id = @clientMessageId
      AND dedupe_window_ends_at >= @asOf
  `);
  const deleteExpiredStatement = db.prepare(`
    DELETE FROM direct_message_idempotency_records
    WHERE dedupe_window_ends_at < ?
  `);
  const insertStatement = db.prepare(`
    INSERT INTO direct_message_idempotency_records (
      sender_id,
      recipient_id,
      client_message_id,
      thread_id,
      first_accepted_message_id,
      first_accepted_at,
      dedupe_window_ends_at,
      request_hash
    ) VALUES (
      @senderId,
      @recipientId,
      @clientMessageId,
      @threadId,
      @firstAcceptedMessageId,
      @firstAcceptedAt,
      @dedupeWindowEndsAt,
      @requestHash
    )
  `);
  const listRecordsStatement = db.prepare(`
    SELECT
      sender_id AS senderId,
      recipient_id AS recipientId,
      client_message_id AS clientMessageId,
      thread_id AS threadId,
      first_accepted_message_id AS firstAcceptedMessageId,
      first_accepted_at AS firstAcceptedAt,
      dedupe_window_ends_at AS dedupeWindowEndsAt,
      request_hash AS requestHash
    FROM direct_message_idempotency_records
    ORDER BY first_accepted_at ASC, client_message_id ASC
  `);

  return {
    deleteExpired({ asOf }) {
      deleteExpiredStatement.run(asOf);
    },
    findActiveRecord({
      asOf,
      clientMessageId,
      recipientId,
      senderId
    }) {
      return hydrateRecord(
        findActiveRecordStatement.get({
          asOf,
          clientMessageId,
          recipientId,
          senderId
        })
      );
    },
    listRecords() {
      return listRecordsStatement.all().map(hydrateRecord);
    },
    saveAcceptedRecord(record) {
      const normalizedRecord = createSendIdempotencyRecord(record);
      insertStatement.run(normalizedRecord);
      return hydrateRecord(normalizedRecord);
    }
  };
}

