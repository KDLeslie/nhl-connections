/* Purpose: Track UC-06 validation outage blocking and recovery/alert logging state. */

import { TURN_REASON_CODE } from '../api/errors/turnSubmissionErrors.js';

/**
 * Create the validation-availability gate for turn submissions.
 * @param {{
 *   alertThresholdSeconds?: number,
 *   logger?: { record: (event: Record<string, unknown>) => void }
 * }} options
 */
export function createTurnAvailabilityService({
  alertThresholdSeconds = 30,
  logger = {
    record() {}
  }
} = {}) {
  const blockedMatches = new Map();

  return {
    buildRetryContext() {
      return {
        reasonCode: TURN_REASON_CODE.NHL_VALIDATION_TEMPORARILY_UNAVAILABLE,
        retryMode: 'auto_retry_then_manual',
        stateExpectation: 'match_progress_unchanged'
      };
    },
    clearUnavailable(matchId, occurredAt) {
      if (!blockedMatches.has(matchId)) {
        return;
      }

      blockedMatches.delete(matchId);
      logger.record({
        eventType: 'turn_validation_recovered',
        matchId,
        occurredAt
      });
    },
    markUnavailable(matchId, occurredAt) {
      const existing = blockedMatches.get(matchId);
      if (!existing) {
        blockedMatches.set(matchId, {
          alerted: false,
          blockedAt: occurredAt
        });
        logger.record({
          eventType: 'turn_validation_unavailable',
          matchId,
          occurredAt
        });
        return;
      }

      const blockedForMilliseconds = Date.parse(occurredAt) - Date.parse(existing.blockedAt);
      if (!existing.alerted && blockedForMilliseconds >= alertThresholdSeconds * 1000) {
        existing.alerted = true;
        logger.record({
          blockedForMilliseconds,
          eventType: 'turn_validation_unavailable_alert',
          matchId,
          occurredAt
        });
      }
    },
    shouldBlock(matchId) {
      return blockedMatches.has(matchId);
    }
  };
}
