/* Purpose: Adapt the shared NHL identity and teammate validation stack for single-player practice. */

/**
 * Create the UC-30 NHL validation gateway.
 * @param {{
 *   playerIdentityResolutionService: ReturnType<import('../../services/validation/playerIdentityResolutionService.js').createPlayerIdentityResolutionService>,
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   teammateValidationService: ReturnType<import('../../services/teammateValidationService.js').createTeammateValidationService>
 * }} options
 */
export function createNhlValidationGateway({
  playerIdentityResolutionService,
  playerRelationshipRepository,
  teammateValidationService
}) {
  function buildPlayerProjection(playerId) {
    const playerRecord = playerRelationshipRepository.findCanonicalPlayer(playerId);

    return {
      displayName: playerRecord?.displayName ?? playerId,
      playerId
    };
  }

  return {
    /**
     * Return the public player payload for one canonical id.
     * @param {string} playerId
     */
    getPlayerById(playerId) {
      return buildPlayerProjection(playerId);
    },
    /**
     * Return canonical players that have at least one teammate edge.
     */
    listChallengePlayerIds() {
      return playerRelationshipRepository
        .listCanonicalPlayers()
        .map((player) => player.canonicalPlayerId)
        .filter(
          (playerId) =>
            playerRelationshipRepository.listTeammateIdsForPlayer({
              playerId
            }).length > 0
        );
    },
    /**
     * Return the direct teammate ids for one canonical player.
     * @param {string} playerId
     */
    listTeammateIdsForPlayer(playerId) {
      return playerRelationshipRepository.listTeammateIdsForPlayer({
        playerId
      });
    },
    /**
     * Resolve one submitted player string against the authoritative NHL catalog.
     * @param {{
     *   currentPlayerId: string,
     *   occurredAt: string,
     *   submittedPlayerText: string
     * }} options
     */
    resolveSubmittedPlayer({ currentPlayerId, occurredAt, submittedPlayerText }) {
      return playerIdentityResolutionService.resolvePlayerIdentity({
        currentPlayerId,
        occurredAt,
        submittedPlayerText
      });
    },
    /**
     * Resolve one user-selected canonical player id against the authoritative NHL catalog.
     * @param {{
     *   occurredAt: string,
     *   submittedCanonicalPlayerId: string,
     *   submittedPlayerText: string
     * }} options
     */
    resolveSelectedPlayer({ occurredAt, submittedCanonicalPlayerId, submittedPlayerText }) {
      if (typeof playerIdentityResolutionService.resolveSelectedCanonicalPlayer !== 'function') {
        return null;
      }

      return playerIdentityResolutionService.resolveSelectedCanonicalPlayer({
        occurredAt,
        submittedCanonicalPlayerId,
        submittedPlayerText
      });
    },
    /**
     * Return teammate evidence for one candidate submission.
     * @param {{ currentPlayerId: string, submittedCanonicalPlayerId: string }} options
     */
    findTeammateEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
      return teammateValidationService.findTeammateEvidence({
        currentPlayerId,
        submittedCanonicalPlayerId
      });
    },
    /**
     * Compute the shortest teammate-chain length between two canonical players.
     * @param {{ endPlayerId: string, startPlayerId: string }} options
     */
    findShortestPathLength({ endPlayerId, startPlayerId }) {
      if (startPlayerId === endPlayerId) {
        return 0;
      }

      const queue = [
        {
          distance: 0,
          playerId: startPlayerId
        }
      ];
      const visited = new Set([startPlayerId]);

      while (queue.length > 0) {
        const currentEntry = queue.shift();

        const teammates = playerRelationshipRepository.listTeammateIdsForPlayer({
          playerId: currentEntry.playerId
        });

        for (const teammateId of teammates) {
          if (visited.has(teammateId)) {
            continue;
          }

          const nextDistance = currentEntry.distance + 1;
          if (teammateId === endPlayerId) {
            return nextDistance;
          }

          visited.add(teammateId);
          queue.push({
            distance: nextDistance,
            playerId: teammateId
          });
        }
      }

      return null;
    }
  };
}
