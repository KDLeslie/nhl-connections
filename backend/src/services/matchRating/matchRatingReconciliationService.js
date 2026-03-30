/* Purpose: Manage retryable UC-26 rating persistence reconciliation items. */
import { createRatingReconciliationItem } from '../../models/matchRating/ratingReconciliationItemModel.js';

/**
 * Create the match rating reconciliation service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRatingRepository: ReturnType<import('../../repositories/matchRating/matchRatingRepository.js').createMatchRatingRepository>,
 *   operationalEventService: ReturnType<import('./matchRatingOperationalEventService.js').createMatchRatingOperationalEventService>
 * }} options
 */
export function createMatchRatingReconciliationService({
  clock,
  matchRatingRepository,
  operationalEventService
}) {
  function recordFailure({ processingRequestId, participantAccountId, matchId }) {
    const existing = matchRatingRepository.findReconciliationItem(
      processingRequestId,
      participantAccountId
    );

    if (existing && existing.reconciliationStatus === 'pending_retry') {
      return existing;
    }

    const createdAt = clock.now().toISOString();
    const item = createRatingReconciliationItem({
      reconciliationItemId: matchRatingRepository.createId(),
      processingRequestId,
      participantAccountId,
      reconciliationStatus: 'pending_retry',
      pendingReason: 'storage_failure',
      createdAt,
      nextRetryAt: null
    });
    matchRatingRepository.saveReconciliationItem(item);

    operationalEventService.recordEvent({
      correlationProcessingRequestId: processingRequestId,
      eventType: 'persistence_retryable_failure',
      matchId,
      metadata: {
        pendingReason: 'storage_failure'
      },
      participantAccountId
    });

    return item;
  }

  function markResolved({ processingRequestId, participantAccountId }) {
    const existing = matchRatingRepository.findReconciliationItem(
      processingRequestId,
      participantAccountId
    );
    if (!existing) {
      return null;
    }

    return matchRatingRepository.updateReconciliationItem(existing.reconciliationItemId, (current) => ({
      ...current,
      reconciliationStatus: 'completed',
      resolvedAt: clock.now().toISOString()
    }));
  }

  function cancelForAdjudication({ processingRequestId, matchId }) {
    const items = matchRatingRepository.listPendingReconciliationItems(processingRequestId);
    items.forEach((item) => {
      matchRatingRepository.updateReconciliationItem(item.reconciliationItemId, (current) => ({
        ...current,
        reconciliationStatus: 'canceled_for_adjudication',
        pendingReason: 'adjudication_hold',
        resolvedAt: clock.now().toISOString()
      }));

      operationalEventService.recordEvent({
        correlationProcessingRequestId: processingRequestId,
        eventType: 'adjudication_hold_started',
        matchId,
        metadata: {
          reconciliationItemId: item.reconciliationItemId
        },
        participantAccountId: item.participantAccountId
      });
    });
  }

  return {
    cancelForAdjudication,
    markResolved,
    recordFailure
  };
}
