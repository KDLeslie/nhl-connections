/* Purpose: Validate UC-43 gameplay actions against canonical NHL relationship evidence. */

/**
 * Create the canonical relationship validator.
 * @param {{
 *   playerRelationshipQueryService?: { queryRelationship: (options: { playerAId: string, playerBId: string }) => { relationshipFound: boolean } }
 * }} options
 */
export function createValidateCanonicalRelationship({
  playerRelationshipQueryService = null
} = {}) {
  return {
    validate({ action, match }) {
      if (action?.canonicalRelationshipValid === false) {
        return false;
      }

      if (!playerRelationshipQueryService) {
        return true;
      }

      const fromPlayerId = action?.payload?.fromPlayerId ?? match.state.lastCanonicalPlayerId ?? null;
      const toPlayerId = action?.payload?.toPlayerId ?? null;
      if (!fromPlayerId || !toPlayerId) {
        return true;
      }

      return playerRelationshipQueryService.queryRelationship({
        playerAId: fromPlayerId,
        playerBId: toPlayerId
      }).relationshipFound;
    }
  };
}

