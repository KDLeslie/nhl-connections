/* Purpose: Evaluate in-band ranked candidates with connection-priority and provisional preference for UC-28. */
import { randomUUID } from 'node:crypto';
import {
  createMatchmakingCandidateSet,
  MATCHMAKING_SELECTION_REASON
} from '../../models/matchmaking/matchmakingCandidateSetModel.js';
import {
  readActiveBandValue
} from '../../models/matchmaking/matchmakingSearchPolicyModel.js';
import {
  RANKED_MATCHMAKING_RATING_STATUS
} from '../../models/matchmaking/rankedMatchmakingRequestModel.js';

function asNumberOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readEloDifference(request, candidate) {
  const left = asNumberOrNull(request.ratingValue);
  const right = asNumberOrNull(candidate.ratingValue);

  if (left === null || right === null) {
    return null;
  }

  return Math.abs(left - right);
}

function isEstablished(request) {
  return request.ratingStatus === RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED;
}

/**
 * Create the ranked matchmaking candidate-selection service.
 * @param {{
 *   rankedMatchmakingRepository: ReturnType<import('../../repositories/matchmaking/rankedMatchmakingRepository.js').createRankedMatchmakingRepository>
 * }} options
 */
export function createRankedMatchmakingSelectionService({
  rankedMatchmakingRepository
}) {
  function isCandidateEligible({ activeBandValue, candidate, request, searchPolicy }) {
    if (!isEstablished(request)) {
      if (
        candidate.ratingStatus === RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED &&
        searchPolicy.preferProvisionalOpponents &&
        searchPolicy.allowEstablishedFallback === false
      ) {
        return false;
      }

      return true;
    }

    const eloDifference = readEloDifference(request, candidate);
    if (eloDifference === null) {
      return false;
    }

    return eloDifference <= activeBandValue;
  }

  function selectFromPool(pool) {
    return [...pool].sort((left, right) => {
      if (left.connectionRank !== right.connectionRank) {
        return right.connectionRank - left.connectionRank;
      }

      if (left.eloDifference !== right.eloDifference) {
        return left.eloDifference - right.eloDifference;
      }

        return left.candidateRequest.requestId.localeCompare(right.candidateRequest.requestId);
    })[0] ?? null;
  }

  return {
    evaluate({ candidateRequests, request, searchPolicy, selectedAt }) {
      const activeBandValue = readActiveBandValue(searchPolicy);
      const evaluatedCandidates = candidateRequests.map((candidateRequest) => {
        const eloDifference = readEloDifference(request, candidateRequest);

        return {
          candidateRequest,
          connectionRank: rankedMatchmakingRepository.readConnectionQuality(
            request.playerId,
            candidateRequest.playerId
          ),
          eloDifference: eloDifference === null ? Number.MAX_SAFE_INTEGER : eloDifference,
          isProvisionalCandidate:
            candidateRequest.ratingStatus !== RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED
        };
      });

      const eligibleCandidates = evaluatedCandidates.filter((candidate) =>
        isCandidateEligible({
          activeBandValue,
          candidate: candidate.candidateRequest,
          request,
          searchPolicy
        })
      );

      let workingPool = eligibleCandidates;
      let selectionReason = null;

      if (!isEstablished(request) && searchPolicy.preferProvisionalOpponents) {
        const provisionalCandidates = eligibleCandidates.filter(
          (candidate) => candidate.isProvisionalCandidate
        );
        if (provisionalCandidates.length > 0) {
          workingPool = provisionalCandidates;
          selectionReason = MATCHMAKING_SELECTION_REASON.PREFERRED_PROVISIONAL_OPPONENT;
        }
      }

      const selectedCandidate = selectFromPool(workingPool);
      const preferredOpponentId = selectedCandidate?.candidateRequest.requestId ?? null;

      if (!selectionReason && selectedCandidate) {
        selectionReason =
          workingPool.length === 1
            ? MATCHMAKING_SELECTION_REASON.ONLY_ELIGIBLE_OPPONENT
            : MATCHMAKING_SELECTION_REASON.BEST_CONNECTION_WITHIN_BAND;
      }

      const candidateSet = createMatchmakingCandidateSet({
        activeBandLevel: searchPolicy.activeBandLevel,
        candidateSetId: randomUUID(),
        eligibleOpponentIds: eligibleCandidates.map((candidate) => candidate.candidateRequest.requestId),
        evaluatedAt: selectedAt,
        preferredOpponentConnectionRank: selectedCandidate?.connectionRank ?? null,
        preferredOpponentEloDifference:
          selectedCandidate && Number.isFinite(selectedCandidate.eloDifference)
            ? selectedCandidate.eloDifference
            : null,
        preferredOpponentId,
        requestId: request.requestId,
        selectionReason
      });

      return {
        candidateSet,
        selectedCandidateRequest: selectedCandidate?.candidateRequest ?? null
      };
    }
  };
}
