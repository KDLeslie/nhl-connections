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
  const EMPTY_PLAYER_IDS = Object.freeze([]);
  let cachedGraphSnapshot = null;
  let cachedRevisions = {
    canonicalPlayersRevision: null,
    relationshipsRevision: null
  };

  function normalizePlayerId(playerId) {
    if (typeof playerId !== 'string') {
      return null;
    }

    const normalizedPlayerId = playerId.trim();
    return normalizedPlayerId.length > 0 ? normalizedPlayerId : null;
  }

  function buildGraphSnapshot() {
    const teammateIdSetsByPlayerId = new Map();

    for (const relationship of playerRelationshipRepository.listRelationships()) {
      const playerAId = normalizePlayerId(relationship?.playerAId);
      const playerBId = normalizePlayerId(relationship?.playerBId);

      if (!playerAId || !playerBId || playerAId === playerBId) {
        continue;
      }

      if (!teammateIdSetsByPlayerId.has(playerAId)) {
        teammateIdSetsByPlayerId.set(playerAId, new Set());
      }
      if (!teammateIdSetsByPlayerId.has(playerBId)) {
        teammateIdSetsByPlayerId.set(playerBId, new Set());
      }

      teammateIdSetsByPlayerId.get(playerAId).add(playerBId);
      teammateIdSetsByPlayerId.get(playerBId).add(playerAId);
    }

    const teammateIdsByPlayerId = new Map();
    teammateIdSetsByPlayerId.forEach((teammateIdSet, playerId) => {
      teammateIdsByPlayerId.set(playerId, [...teammateIdSet].sort((left, right) => left.localeCompare(right)));
    });

    const challengePlayerIds = playerRelationshipRepository
      .listCanonicalPlayers()
      .map((player) => normalizePlayerId(player?.canonicalPlayerId))
      .filter((playerId) => Boolean(playerId) && (teammateIdsByPlayerId.get(playerId)?.length ?? 0) > 0)
      .sort((left, right) => left.localeCompare(right));

    return {
      challengePlayerIds,
      teammateIdsByPlayerId
    };
  }

  function readGraphSnapshot() {
    if (typeof playerRelationshipRepository.getSearchRevisions !== 'function') {
      return buildGraphSnapshot();
    }

    const revisions = playerRelationshipRepository.getSearchRevisions();
    const nextRevisions = {
      canonicalPlayersRevision: revisions?.canonicalPlayersRevision ?? null,
      relationshipsRevision: revisions?.relationshipsRevision ?? null
    };

    if (
      !cachedGraphSnapshot ||
      cachedRevisions.canonicalPlayersRevision !== nextRevisions.canonicalPlayersRevision ||
      cachedRevisions.relationshipsRevision !== nextRevisions.relationshipsRevision
    ) {
      cachedGraphSnapshot = buildGraphSnapshot();
      cachedRevisions = nextRevisions;
    }

    return cachedGraphSnapshot;
  }

  function readTeammateIdsForPlayer(playerId, graphSnapshot = readGraphSnapshot()) {
    const normalizedPlayerId = normalizePlayerId(playerId);
    if (!normalizedPlayerId) {
      return EMPTY_PLAYER_IDS;
    }

    return graphSnapshot.teammateIdsByPlayerId.get(normalizedPlayerId) ?? EMPTY_PLAYER_IDS;
  }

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
      return [...readGraphSnapshot().challengePlayerIds];
    },
    /**
     * Return the direct teammate ids for one canonical player.
     * @param {string} playerId
     */
    listTeammateIdsForPlayer(playerId) {
      return [...readTeammateIdsForPlayer(playerId)];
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
     * Compute one shortest teammate chain between two canonical players.
     * @param {{ endPlayerId: string, startPlayerId: string }} options
     */
    findShortestPath({ endPlayerId, startPlayerId }) {
      if (startPlayerId === endPlayerId) {
        return [startPlayerId];
      }

      const graphSnapshot = readGraphSnapshot();
      const queue = [startPlayerId];
      let queueReadIndex = 0;
      const previousPlayerById = new Map();
      const visited = new Set([startPlayerId]);

      while (queueReadIndex < queue.length) {
        const currentPlayerId = queue[queueReadIndex];
        queueReadIndex += 1;
        const teammates = readTeammateIdsForPlayer(currentPlayerId, graphSnapshot);

        for (const teammateId of teammates) {
          if (visited.has(teammateId)) {
            continue;
          }

          previousPlayerById.set(teammateId, currentPlayerId);
          if (teammateId === endPlayerId) {
            const path = [endPlayerId];
            let cursor = endPlayerId;

            while (cursor !== startPlayerId) {
              cursor = previousPlayerById.get(cursor);
              if (!cursor) {
                return null;
              }

              path.unshift(cursor);
            }

            return path;
          }

          visited.add(teammateId);
          queue.push(teammateId);
        }
      }

      return null;
    },
    /**
     * Compute the shortest teammate-chain length between two canonical players.
     * @param {{ endPlayerId: string, startPlayerId: string }} options
     */
    findShortestPathLength({ endPlayerId, startPlayerId }) {
      const path = this.findShortestPath({
        endPlayerId,
        startPlayerId
      });
      return Array.isArray(path) ? Math.max(path.length - 1, 0) : null;
    }
  };
}
