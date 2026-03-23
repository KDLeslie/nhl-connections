/* Purpose: Map authoritative chain state into realtime event payload contracts. */

import { createChainStateDto } from './chainTypes.js';

function normalizeResyncReason(reason) {
  return ['mismatch', 'out_of_order', 'stale'].includes(reason) ? reason : 'mismatch';
}

/**
 * Create payload mappers for chain realtime events.
 */
export function createChainEventMapper() {
  return {
    toResyncFailedPayload({ error, matchId }) {
      return {
        error: typeof error === 'string' && error.trim().length > 0 ? error : 'Chain resync failed.',
        matchId
      };
    },
    toResyncRequiredPayload({ matchId, reason }) {
      return {
        matchId,
        reason: normalizeResyncReason(reason)
      };
    },
    toUpdatedPayload(chainState) {
      const normalized = createChainStateDto(chainState);
      return {
        entries: normalized.entries,
        lastUpdatedAt: normalized.lastUpdatedAt,
        matchId: normalized.matchId,
        version: normalized.version
      };
    }
  };
}
