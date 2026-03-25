/* Purpose: Produce explicit outage rejection payloads and retry guidance for UC-40. */
import { ApiError } from '../../api/error-handler.js';

export const OUTAGE_RETRY_CONDITION = 'retry after service recovery is confirmed';
export const OUTAGE_REASON = 'service temporarily unavailable';

/**
 * Create the outage-rejection helper.
 */
export function createOutageActionRejectionService() {
  return {
    createApiError() {
      return new ApiError({
        details: {
          retryCondition: OUTAGE_RETRY_CONDITION,
          validationStatus: 'rejected_unavailable'
        },
        errorCode: 'realtime_service_unavailable',
        message: OUTAGE_REASON,
        retryAfterHuman: OUTAGE_RETRY_CONDITION,
        retryAfterSeconds: 3,
        retryable: true,
        status: 503
      });
    },
    toResponseBody() {
      return {
        message: OUTAGE_REASON,
        retryCondition: OUTAGE_RETRY_CONDITION,
        validationStatus: 'rejected_unavailable'
      };
    }
  };
}
