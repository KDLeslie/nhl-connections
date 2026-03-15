/* Purpose: Classify UC-38 refresh failures into stable fetch or integrity outcomes and alert types. */

import { REFRESH_FAILURE_ALERT_TYPES } from '../../models/datasetRefresh/index.js';

/**
 * Create the source-failure classifier.
 */
export function createSourceFailureClassifier() {
  return {
    classify(error) {
      if (error?.code === 'source_unavailable') {
        return {
          alertType: REFRESH_FAILURE_ALERT_TYPES.FETCH_FAILURE,
          failureReason: 'source_unavailable_after_retries',
          runStatus: 'failed_fetch',
          summary: 'Source fetch retries were exhausted and the last known good dataset remained active.'
        };
      }

      if (
        error?.code === 'malformed_source_payload' ||
        error?.code === 'malformed_source_record'
      ) {
        return {
          alertType: REFRESH_FAILURE_ALERT_TYPES.INTEGRITY_FAILURE,
          failureReason: 'malformed_source_record',
          runStatus: 'failed_integrity',
          summary: 'Source normalization rejected malformed records and blocked candidate publication.'
        };
      }

      if (error?.code === 'candidate_integrity_failed') {
        return {
          alertType: REFRESH_FAILURE_ALERT_TYPES.INTEGRITY_FAILURE,
          failureReason: 'candidate_integrity_failed',
          runStatus: 'failed_integrity',
          summary: 'Candidate integrity checks failed and the last known good dataset remained active.'
        };
      }

      return {
        alertType: REFRESH_FAILURE_ALERT_TYPES.INTEGRITY_FAILURE,
        failureReason: 'refresh_failed_unexpectedly',
        runStatus: 'failed_integrity',
        summary: 'An unexpected refresh failure occurred and candidate publication was blocked.'
      };
    }
  };
}

