/* Purpose: Read one persistent competitive rating with read-only match projection and availability handling for UC-25. */
import { COMPETITIVE_RATING_VISIBLE_CONTEXTS } from '../../models/competitiveRating/competitiveRatingRecordModel.js';

/**
 * Create the competitive-rating read service.
 * @param {{
 *   accessService: ReturnType<import('./competitiveRatingAccessService.js').createCompetitiveRatingAccessService>,
 *   matchProjectionService: ReturnType<import('./competitiveRatingMatchProjectionService.js').createCompetitiveRatingMatchProjectionService>,
 *   operationalEventService: ReturnType<import('./competitiveRatingOperationalEventService.js').createCompetitiveRatingOperationalEventService>,
 *   repository: ReturnType<import('../../repositories/competitiveRating/competitiveRatingRepository.js').createCompetitiveRatingRepository>
 * }} options
 */
export function createCompetitiveRatingReadService({
  accessService,
  matchProjectionService,
  operationalEventService,
  repository
}) {
  return {
    getCurrentRating({ accountId, correlationRequestId }) {
      try {
        const lookup = repository.loadRecord(accountId);

        if (lookup.state === 'missing') {
          return {
            status: 'not_initialized'
          };
        }

        if (lookup.state === 'invalid') {
          operationalEventService.recordEvent({
            accountId,
            correlationRequestId,
            eventType: 'existing_rating_invalid',
            metadata: {
              reason: 'existing_record_invalid'
            },
            sourceContext: 'competitive_profile'
          });

          return {
            ...accessService.buildReadTemporaryUnavailableResponse({
              reason: 'existing_record_invalid'
            }),
            status: 'temporary_unavailable'
          };
        }

        const lastRetrievedAt = repository.touchLastRetrievedAt(accountId);
        const matchProjection = matchProjectionService.createProjection({
          accountId,
          eloRating: lookup.record.eloRating
        });

        return {
          eloRating: lookup.record.eloRating,
          initializedAt: lookup.record.initializedAt,
          lastRetrievedAt,
          matchProjection,
          status: 'available',
          visibleContexts: [...COMPETITIVE_RATING_VISIBLE_CONTEXTS]
        };
      } catch (error) {
        if (error?.code === 'COMPETITIVE_RATING_STORAGE_UNAVAILABLE') {
          operationalEventService.recordEvent({
            accountId,
            correlationRequestId,
            eventType: 'creation_temporarily_unavailable',
            metadata: {
              reason: 'storage_unavailable'
            },
            sourceContext: 'competitive_profile'
          });

          return {
            ...accessService.buildReadTemporaryUnavailableResponse({
              reason: 'storage_unavailable'
            }),
            status: 'temporary_unavailable'
          };
        }

        throw error;
      }
    }
  };
}
