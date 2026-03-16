/* Purpose: Persist blocked-send moderation review metadata for UC-24 audit retrieval. */

/**
 * Create the direct-message moderation repository.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createDirectMessageModerationRepository({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO direct_message_moderation_events (
      event_id,
      thread_id,
      sender_id,
      recipient_id,
      occurred_at,
      reason_code,
      review_status,
      content_fingerprint,
      redacted_preview,
      policy_version
    ) VALUES (
      @eventId,
      @threadId,
      @senderId,
      @recipientId,
      @occurredAt,
      @reasonCode,
      @reviewStatus,
      @contentFingerprint,
      @redactedPreview,
      @policyVersion
    )
  `);
  const findByIdStatement = db.prepare(`
    SELECT
      event_id AS eventId,
      thread_id AS threadId,
      sender_id AS senderId,
      recipient_id AS recipientId,
      occurred_at AS occurredAt,
      reason_code AS reasonCode,
      review_status AS reviewStatus,
      content_fingerprint AS contentFingerprint,
      redacted_preview AS redactedPreview,
      policy_version AS policyVersion
    FROM direct_message_moderation_events
    WHERE event_id = ?
  `);
  const listEventsStatement = db.prepare(`
    SELECT
      event_id AS eventId,
      thread_id AS threadId,
      sender_id AS senderId,
      recipient_id AS recipientId,
      occurred_at AS occurredAt,
      reason_code AS reasonCode,
      review_status AS reviewStatus,
      content_fingerprint AS contentFingerprint,
      redacted_preview AS redactedPreview,
      policy_version AS policyVersion
    FROM direct_message_moderation_events
    ORDER BY occurred_at ASC, event_id ASC
  `);

  return {
    create(event) {
      insertStatement.run(event);
      return findByIdStatement.get(event.eventId);
    },
    findById(eventId) {
      return findByIdStatement.get(eventId) ?? null;
    },
    listEvents() {
      return listEventsStatement.all();
    }
  };
}
