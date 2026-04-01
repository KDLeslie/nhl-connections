/* Purpose: Compute UC-26 rating deltas for finalized ranked match outcomes. */
import { ApiError } from '../../api/error-handler.js';
import {
  createRatingDeltaComputation,
  MATCH_RATING_OUTCOMES
} from '../../models/matchRating/ratingDeltaComputationModel.js';

const STANDARD_K_FACTOR = 32;

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + (10 ** ((opponentRating - playerRating) / 400)));
}

function calculateDelta({ playerRating, opponentRating, score, kFactor }) {
  const expectedScore = calculateExpectedScore(playerRating, opponentRating);
  return Math.round(kFactor * (score - expectedScore));
}

function determineActualOutcome({ participantAccountId, winnerAccountId }) {
  if (winnerAccountId === null) {
    return MATCH_RATING_OUTCOMES[2];
  }

  return participantAccountId === winnerAccountId
    ? MATCH_RATING_OUTCOMES[0]
    : MATCH_RATING_OUTCOMES[1];
}

/**
 * Create one rating computation service for UC-26 outcomes.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>,
 *   provisionalRatingPolicyService?: ReturnType<import('./provisionalRatingPolicyService.js').createProvisionalRatingPolicyService>
 * }} options
 */
export function createMatchRatingComputationService({
  clock,
  matchRatingRepository,
  provisionalRatingPolicyService = null
}) {
  function assertTwoParticipants(participantStates) {
    if (!Array.isArray(participantStates) || participantStates.length !== 2) {
      throw new ApiError({
        errorCode: 'MATCH_RATING_COMPUTATION_INVALID_PARTICIPANTS',
        message: 'Exactly two participant rating states are required.',
        status: 400
      });
    }
  }

  function resolveWinnerAccountId(participantStates, winnerAccountId) {
    if (winnerAccountId === null || winnerAccountId === undefined || winnerAccountId === '') {
      return null;
    }

    const normalizedWinner = String(winnerAccountId).trim();
    const allowed = participantStates.map((state) => state.participantAccountId);
    if (!allowed.includes(normalizedWinner)) {
      throw new ApiError({
        errorCode: 'MATCH_RATING_COMPUTATION_INVALID_WINNER',
        message: 'winnerAccountId must match one of the participant accounts.',
        status: 400
      });
    }

    return normalizedWinner;
  }

  return {
    compute({
      processingRequestId,
      participantStates,
      winnerAccountId
    }) {
      assertTwoParticipants(participantStates);

      const computedAt = clock.now().toISOString();
      const winner = resolveWinnerAccountId(participantStates, winnerAccountId ?? null);
      const [left, right] = participantStates;

      if (left.stateAvailability !== 'available' || right.stateAvailability !== 'available') {
        throw new ApiError({
          errorCode: 'MATCH_RATING_COMPUTATION_UNAVAILABLE',
          message: 'Participant rating states must be available to compute deltas.',
          status: 400
        });
      }

      const leftScore = winner === null ? 0.5 : winner === left.participantAccountId ? 1 : 0;
      const rightScore = winner === null ? 0.5 : 1 - leftScore;
      const provisionalKFactor = provisionalRatingPolicyService?.getKFactor?.() ?? STANDARD_K_FACTOR;
      const leftKFactor = left.ratingPolicyType === 'provisional' ? provisionalKFactor : STANDARD_K_FACTOR;
      const rightKFactor = right.ratingPolicyType === 'provisional' ? provisionalKFactor : STANDARD_K_FACTOR;
      const leftDelta = calculateDelta({
        playerRating: left.currentEloRating,
        opponentRating: right.currentEloRating,
        score: leftScore,
        kFactor: leftKFactor
      });
      const rightDelta = calculateDelta({
        playerRating: right.currentEloRating,
        opponentRating: left.currentEloRating,
        score: rightScore,
        kFactor: rightKFactor
      });

      const leftPostMatch = Math.max(0, Math.round(left.currentEloRating + leftDelta));
      const rightPostMatch = Math.max(0, Math.round(right.currentEloRating + rightDelta));

      return [
        createRatingDeltaComputation({
          ratingDeltaComputationId: matchRatingRepository.createId(),
          processingRequestId,
          participantAccountId: left.participantAccountId,
          preMatchEloRating: left.currentEloRating,
          expectedOutcomeProfile: 'standard_expected',
          actualOutcome: determineActualOutcome({
            participantAccountId: left.participantAccountId,
            winnerAccountId: winner
          }),
          appliedPolicyType: left.ratingPolicyType,
          ratingDelta: leftDelta,
          postMatchEloRating: leftPostMatch,
          computationStatus: 'calculated',
          computedAt
        }),
        createRatingDeltaComputation({
          ratingDeltaComputationId: matchRatingRepository.createId(),
          processingRequestId,
          participantAccountId: right.participantAccountId,
          preMatchEloRating: right.currentEloRating,
          expectedOutcomeProfile: 'standard_expected',
          actualOutcome: determineActualOutcome({
            participantAccountId: right.participantAccountId,
            winnerAccountId: winner
          }),
          appliedPolicyType: right.ratingPolicyType,
          ratingDelta: rightDelta,
          postMatchEloRating: rightPostMatch,
          computationStatus: 'calculated',
          computedAt
        })
      ];
    }
  };
}
