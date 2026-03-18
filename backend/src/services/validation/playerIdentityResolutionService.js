/* Purpose: Resolve submitted player names to one canonical NHL identity before evidence validation. */

function normalizePlayerSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Create the UC-35 player identity-resolution service.
 * @param {{
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createPlayerIdentityResolutionService({
  playerRelationshipRepository
}) {
  function hasRelationshipEvidence(currentPlayerId, candidatePlayerId) {
    const [playerAId, playerBId] = [currentPlayerId, candidatePlayerId].sort();
    return (
      playerRelationshipRepository.findRelationshipEvidence({
        playerAId,
        playerBId,
        readMode: 'current_query_ready_state'
      }).length > 0
    );
  }

  return {
    normalizePlayerSearchText,
    resolvePlayerIdentity({ currentPlayerId, occurredAt, submittedPlayerText }) {
      const normalizedSubmittedText = normalizePlayerSearchText(submittedPlayerText);
      const candidates = playerRelationshipRepository
        .listCanonicalPlayers()
        .filter(
          (player) =>
            player.normalizedName === normalizedSubmittedText ||
            normalizePlayerSearchText(player.displayName) === normalizedSubmittedText
        )
        .map((player) => ({
          canonicalPlayerId: player.canonicalPlayerId,
          birthYear: Number.isInteger(player.sourceAttributes?.birthYear)
            ? player.sourceAttributes.birthYear
            : undefined,
          displayName: player.displayName,
          normalizedName: player.normalizedName,
          position:
            typeof player.sourceAttributes?.position === 'string'
              ? player.sourceAttributes.position
              : undefined,
          seasonLabel:
            typeof player.sourceAttributes?.seasonLabel === 'string'
              ? player.sourceAttributes.seasonLabel
              : undefined,
          teamDisplayName:
            typeof player.sourceAttributes?.teamDisplayName === 'string'
              ? player.sourceAttributes.teamDisplayName
              : undefined
        }));

      if (candidates.length === 0) {
        return {
          candidatePlayerIds: [],
          normalizedSubmittedText,
          resolutionStatus: 'not_found',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      if (candidates.length === 1) {
        return {
          candidatePlayerIds: [candidates[0].canonicalPlayerId],
          canonicalPlayerId: candidates[0].canonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'resolved',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      const contextualCandidates = candidates.filter((candidate) =>
        hasRelationshipEvidence(currentPlayerId, candidate.canonicalPlayerId)
      );

      if (contextualCandidates.length === 1) {
        return {
          candidatePlayerIds: candidates.map((candidate) => candidate.canonicalPlayerId),
          canonicalPlayerId: contextualCandidates[0].canonicalPlayerId,
          normalizedSubmittedText,
          resolutionStatus: 'resolved',
          resolvedAt: occurredAt,
          submittedPlayerText
        };
      }

      return {
        candidatePlayerIds: candidates.map((candidate) => candidate.canonicalPlayerId),
        candidates,
        normalizedSubmittedText,
        resolutionStatus: 'ambiguous_blocked',
        resolvedAt: occurredAt,
        submittedPlayerText
      };
    }
  };
}
