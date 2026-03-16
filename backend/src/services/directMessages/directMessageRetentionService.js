/* Purpose: Apply UC-24 history retention and earlier-removal behavior for persistent direct messages. */
import { calculateRetentionExpiresAt } from '../../models/directMessages/DirectMessageRetentionPolicy.js';

/**
 * Create the direct-message retention service.
 * @param {{
 *   clock?: { now: () => Date },
 *   directMessageRepository: ReturnType<import('./directMessageRepository.js').createDirectMessageRepository>,
 *   policy: ReturnType<import('../../models/directMessages/DirectMessageRetentionPolicy.js').createDirectMessageRetentionPolicy>
 * }} options
 */
export function createDirectMessageRetentionService({
  clock = { now: () => new Date() },
  directMessageRepository,
  policy
}) {
  return {
    applyEarlierRemoval({ threadId }) {
      return directMessageRepository.removeThreadHistory({
        threadId
      });
    },
    calculateExpiresAt({ acceptedAt }) {
      return calculateRetentionExpiresAt({
        acceptedAt,
        retentionDays: policy.retentionDays
      });
    },
    purgeExpiredHistory({ now = clock.now().toISOString() } = {}) {
      return directMessageRepository.purgeExpiredThreads({
        cutoffIso: now
      });
    }
  };
}

