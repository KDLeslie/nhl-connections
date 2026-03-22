/* Purpose: Build stable UC-06 chain-entry metadata for accepted submissions. */

import { createChainEntry } from '../models/ChainEntry.js';

/**
 * Create chain metadata service.
 */
export function createChainService() {
  return {
    createEntry({ acceptedAt, canonicalPlayerId, match, participantId }) {
      return createChainEntry({
        canonicalPlayerId,
        entryId: `chain-entry-${match.chainPlayerIds.length}`,
        matchId: match.matchId,
        orderIndex: match.chainPlayerIds.length,
        submittedByParticipantId: participantId,
        timestamp: acceptedAt
      });
    }
  };
}
