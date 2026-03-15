/* Purpose: Retrieve and verify UC-35 NHL same-game teammate evidence from the validation graph. */
import { ApiError } from '../../api/error-handler.js';
import { createOrderedPlayerPair } from '../../models/teammate-relationship-record.js';

function createPairKey(playerAId, playerBId) {
  return createOrderedPlayerPair(playerAId, playerBId).join('::');
}

function normalizeCandidate(candidate, pairKey, index) {
  const gameType = candidate.supportingGameType;
  const qualifies =
    candidate.qualifies ??
    ((gameType === 'regular_season' || gameType === 'playoff') &&
      typeof candidate.supportingTeamId === 'string' &&
      candidate.supportingTeamId.trim().length > 0);

  return {
    candidateId:
      candidate.candidateId ??
      `${pairKey}::${candidate.supportingGameId ?? `candidate-${index + 1}`}`,
    evidenceStatus: qualifies ? 'qualifying' : 'non_qualifying',
    supportingGameId: candidate.supportingGameId,
    supportingGameType: gameType,
    supportingSeasonLabel: candidate.supportingSeasonLabel,
    supportingTeamId: candidate.supportingTeamId
  };
}

/**
 * Create the NHL evidence lookup service.
 * @param {{
 *   graphIngestionService: ReturnType<import('../graph-ingestion-service.js').createGraphIngestionService>,
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createNhlEvidenceLookupService({
  graphIngestionService,
  playerRelationshipRepository
}) {
  const evidenceOverrides = new Map();
  const failureModes = new Map();

  return {
    clearOverrides() {
      evidenceOverrides.clear();
      failureModes.clear();
    },
    lookupEvidence({ currentPlayerId, submittedCanonicalPlayerId }) {
      const pairKey = createPairKey(currentPlayerId, submittedCanonicalPlayerId);
      const dependencyName = failureModes.get(pairKey) ?? failureModes.get('*');

      if (dependencyName) {
        throw new ApiError({
          details: {
            dependencyName
          },
          errorCode: 'nhl_validation_temporarily_unavailable',
          message: 'NHL validation is temporarily unavailable.',
          status: 503
        });
      }

      const [playerAId, playerBId] = createOrderedPlayerPair(
        currentPlayerId,
        submittedCanonicalPlayerId
      );
      const rawCandidates =
        evidenceOverrides.get(pairKey) ??
        playerRelationshipRepository.findRelationshipEvidence({
          playerAId,
          playerBId,
          readMode: graphIngestionService.getValidationReadMode()
        });
      const candidates = rawCandidates.map((candidate, index) =>
        normalizeCandidate(candidate, pairKey, index)
      );

      return {
        candidates,
        qualifyingCandidates: candidates.filter(
          (candidate) => candidate.evidenceStatus === 'qualifying'
        )
      };
    },
    setEvidenceOverride({ candidates, currentPlayerId, submittedCanonicalPlayerId }) {
      evidenceOverrides.set(createPairKey(currentPlayerId, submittedCanonicalPlayerId), [
        ...candidates
      ]);
    },
    setFailureMode({ currentPlayerId = '*', dependencyName, submittedCanonicalPlayerId = '*' }) {
      failureModes.set(
        currentPlayerId === '*' && submittedCanonicalPlayerId === '*'
          ? '*'
          : createPairKey(currentPlayerId, submittedCanonicalPlayerId),
        dependencyName
      );
    }
  };
}
