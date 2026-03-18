/* Purpose: Enforce UC-06 global duplicate-player rejection over the chain. */

/**
 * Create the duplicate-detection service.
 */
export function createTurnDuplicateService() {
  return {
    findDuplicate({ canonicalPlayerId, chainPlayerIds }) {
      const priorOrderIndex = chainPlayerIds.indexOf(canonicalPlayerId);

      if (priorOrderIndex === -1) {
        return null;
      }

      return {
        priorChainEntryId: `chain-entry-${priorOrderIndex}`,
        priorOrderIndex
      };
    }
  };
}
