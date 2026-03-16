/* Purpose: Normalize persistent direct-message thread records for UC-24 storage and tests. */
import { randomUUID } from 'node:crypto';
import { normalizeFriendPair } from '../Friendship.js';

/**
 * Create a stable one-to-one direct-message thread record.
 * @param {{
 *   createdAt?: string,
 *   lastAcceptedMessageAt?: string | null,
 *   participantAId: string,
 *   participantBId: string,
 *   retentionExpiresAt?: string | null,
 *   threadId?: string,
 *   threadStatus?: 'active' | 'removed'
 * }} options
 */
export function createDirectMessageThread({
  createdAt = new Date().toISOString(),
  lastAcceptedMessageAt = null,
  participantAId,
  participantBId,
  retentionExpiresAt = null,
  threadId = randomUUID(),
  threadStatus = 'active'
}) {
  const normalizedParticipants = normalizeFriendPair(participantAId, participantBId);
  return {
    createdAt,
    lastAcceptedMessageAt,
    retentionExpiresAt,
    threadId,
    threadStatus,
    participantAId: normalizedParticipants.userIdA,
    participantBId: normalizedParticipants.userIdB
  };
}

