/* Purpose: Normalize duplicate-send suppression records for persistent direct messages. */

/**
 * Create an accepted direct-message idempotency record.
 * @param {{
 *   clientMessageId: string,
 *   dedupeWindowEndsAt: string,
 *   firstAcceptedAt: string,
 *   firstAcceptedMessageId: string,
 *   recipientId: string,
 *   requestHash: string,
 *   senderId: string,
 *   threadId: string
 * }} options
 */
export function createSendIdempotencyRecord({
  clientMessageId,
  dedupeWindowEndsAt,
  firstAcceptedAt,
  firstAcceptedMessageId,
  recipientId,
  requestHash,
  senderId,
  threadId
}) {
  return {
    clientMessageId,
    dedupeWindowEndsAt,
    firstAcceptedAt,
    firstAcceptedMessageId,
    recipientId,
    requestHash,
    senderId,
    threadId
  };
}

