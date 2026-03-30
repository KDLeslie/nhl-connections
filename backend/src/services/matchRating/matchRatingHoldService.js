/* Purpose: Apply adjudication holds and neutralize UC-26 rating updates after invalidation. */
import { createMatchRatingPersistenceAttempt } from '../../models/matchRating/matchRatingPersistenceAttemptModel.js';

/**
 * Create the match rating hold service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>,
 *   operationalEventService: ReturnType<import('./matchRatingOperationalEventService.js').createMatchRatingOperationalEventService>,
 *   reconciliationService: ReturnType<import('./matchRatingReconciliationService.js').createMatchRatingReconciliationService>
 * }} options
 */
export function createMatchRatingHoldService({
  clock,
  matchRatingRepository,
  operationalEventService,
  reconciliationService
}) {
  function neutralizeAppliedRatings({ matchId, processingRequestId }) {
    const computations = matchRatingRepository.listRatingDeltaComputations(processingRequestId);
    const attemptedAt = clock.now().toISOString();

    computations.forEach((computation) => {
      if (!matchRatingRepository.hasAppliedRating(matchId, computation.participantAccountId)) {
        return;
      }

      matchRatingRepository.reverseRatingUpdate({
        accountId: computation.participantAccountId,
        matchId,
        previousEloRating: computation.preMatchEloRating
      });

      matchRatingRepository.savePersistenceAttempt(
        createMatchRatingPersistenceAttempt({
          persistenceAttemptId: matchRatingRepository.createId(),
          ratingDeltaComputationId: computation.ratingDeltaComputationId,
          attemptNumber: 1,
          attemptStatus: 'neutralized_after_invalidation',
          attemptedAt,
          resolvedAt: attemptedAt
        })
      );

      operationalEventService.recordEvent({
        correlationProcessingRequestId: processingRequestId,
        eventType: 'mid_processing_invalidation_neutralized',
        matchId,
        metadata: {
          previousEloRating: computation.preMatchEloRating
        },
        participantAccountId: computation.participantAccountId
      });
    });
  }

  return {
    applyAdjudicationHold({ matchId, processingRequestId }) {
      neutralizeAppliedRatings({ matchId, processingRequestId });
      reconciliationService.cancelForAdjudication({ matchId, processingRequestId });

      return matchRatingRepository.updateProcessingRequest(processingRequestId, (current) => ({
        ...current,
        processingStatus: 'held_for_adjudication'
      }));
    }
  };
}
