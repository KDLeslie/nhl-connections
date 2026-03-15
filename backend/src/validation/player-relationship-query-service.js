/* Purpose: Serve validation-safe player-relationship answers from the current or last query-ready graph state. */

/**
 * Create the player-relationship query service.
 * @param {{
 *   graphIngestionService: ReturnType<import('../services/graph-ingestion-service.js').createGraphIngestionService>,
 *   playerRelationshipRepository: ReturnType<import('../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createPlayerRelationshipQueryService({
  graphIngestionService,
  playerRelationshipRepository
}) {
  return {
    queryRelationship({ playerAId, playerBId }) {
      const orderedIds = [playerAId, playerBId].sort();
      const queryReadMode = graphIngestionService.getValidationReadMode();
      const relationshipEvidence = playerRelationshipRepository
        .findRelationshipEvidence({
          playerAId: orderedIds[0],
          playerBId: orderedIds[1],
          readMode: queryReadMode
        })
        .map((relationship) => ({
          relationshipId: relationship.relationshipId,
          supportingGameId: relationship.supportingGameId,
          supportingGameType: relationship.supportingGameType,
          supportingSeasonLabel: relationship.supportingSeasonLabel,
          supportingTeamId: relationship.supportingTeamId
        }));

      return {
        playerAId,
        playerBId,
        ...(relationshipEvidence.length > 0
          ? { relationshipEvidence }
          : {}),
        queryReadMode,
        relationshipFound: relationshipEvidence.length > 0
      };
    },
    waitForRepository() {
      return playerRelationshipRepository.waitForIdle();
    }
  };
}
