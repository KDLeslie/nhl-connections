/* Purpose: Ensure one persistent competitive rating per account with duplicate-init suppression for UC-25. */
import { COMPETITIVE_RATING_BASELINE } from '../../models/competitiveRating/competitiveRatingRecordModel.js';

/**
 * Create the competitive-rating ensure service.
 * @param {{
 *   accessService: ReturnType<import('./competitiveRatingAccessService.js').createCompetitiveRatingAccessService>,
 *   baselineValue?: number,
 *   operationalEventService: ReturnType<import('./competitiveRatingOperationalEventService.js').createCompetitiveRatingOperationalEventService>,
 *   repository: ReturnType<import('../../repositories/competitiveRating/competitiveRatingRepository.js').createCompetitiveRatingRepository>
 * }} options
 */
export function createCompetitiveRatingEnsureService({
  accessService,
  baselineValue = COMPETITIVE_RATING_BASELINE,
  operationalEventService,
  repository
}) {
  return {
    ensure({ accountId, correlationRequestId, requestedContext }) {
      try {
        const ensureResult = repository.ensureRecord({
          accountId,
          baselineValue,
          requestedContext
        });

        if (ensureResult.status === 'temporary_unavailable') {
          operationalEventService.recordEvent({
            accountId,
            correlationRequestId,
            eventType: 'existing_rating_invalid',
            metadata: {
              reason: ensureResult.reason
            },
            sourceContext: requestedContext
          });

          return {
            ...accessService.buildTemporaryUnavailableOutcome({
              requestedContext,
              reason: ensureResult.reason
            }),
            requestedContext,
            status: 'temporary_unavailable'
          };
        }

        if (ensureResult.duplicateInitializationSuppressed) {
          operationalEventService.recordEvent({
            accountId,
            correlationRequestId,
            eventType: 'duplicate_init_suppressed',
            metadata: {
              resultingEloRating: ensureResult.record.eloRating
            },
            sourceContext: requestedContext
          });
        }

        return {
          ...accessService.buildRatingAvailableOutcome({
            eloRating: ensureResult.record.eloRating
          }),
          eloRating: ensureResult.record.eloRating,
          initializedAt: ensureResult.record.initializedAt,
          requestedContext,
          status: ensureResult.status
        };
      } catch (error) {
        if (error?.code === 'COMPETITIVE_RATING_STORAGE_UNAVAILABLE') {
          operationalEventService.recordEvent({
            accountId,
            correlationRequestId,
            eventType: 'creation_temporarily_unavailable',
            metadata: {
              attemptedContext: requestedContext,
              reason: 'storage_unavailable'
            },
            sourceContext: requestedContext
          });

          return {
            ...accessService.buildTemporaryUnavailableOutcome({
              requestedContext,
              reason: 'storage_unavailable'
            }),
            requestedContext,
            status: 'temporary_unavailable'
          };
        }

        throw error;
      }
    }
  };
}
