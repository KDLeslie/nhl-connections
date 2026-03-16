/* Purpose: Normalize direct-message moderation review events without storing blocked message bodies. */
import { createHash, randomUUID } from 'node:crypto';

function createFingerprint(content) {
  return createHash('sha256').update(content).digest('hex');
}

function createRedactedPreview(content) {
  const normalized = String(content).trim();
  return normalized.length === 0 ? null : `${normalized.slice(0, 32)}${normalized.length > 32 ? '...' : ''}`;
}

/**
 * Create a moderation review event for one blocked direct-message send attempt.
 * @param {{
 *   content: string,
 *   eventId?: string,
 *   occurredAt?: string,
 *   policyVersion?: string,
 *   reasonCode: string,
 *   recipientId: string,
 *   reviewStatus?: 'pending_review' | 'reviewed_overturned' | 'reviewed_upheld',
 *   senderId: string,
 *   threadId?: string | null
 * }} options
 */
export function createModerationReviewEvent({
  content,
  eventId = randomUUID(),
  occurredAt = new Date().toISOString(),
  policyVersion = 'dm-moderation-v1',
  reasonCode,
  recipientId,
  reviewStatus = 'pending_review',
  senderId,
  threadId = null
}) {
  return {
    contentFingerprint: createFingerprint(content),
    eventId,
    occurredAt,
    policyVersion,
    reasonCode,
    recipientId,
    redactedPreview: createRedactedPreview(content),
    reviewStatus,
    senderId,
    threadId
  };
}
