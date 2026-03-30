/* Purpose: Create and sort UC-16 non-live review records that mirror authoritative opponent usage outcomes. */

import { randomUUID } from 'node:crypto';
import { createOpponentUsageReviewRecord } from '../../models/matchPowerups/opponentUsageReviewRecord.js';

/**
 * Create UC-16 review-record helpers.
 */
export function createOpponentUsageReviewService() {
  return {
    /**
     * Create one review record from an authoritative outcome.
     * @param {{
     *   authoritativeStateVersion: number,
     *   initiatingParticipantId: string,
     *   matchId: string,
     *   powerupDisplayName: string,
     *   powerupId: string,
     *   recordedAt: string,
     *   sequenceNumber: number,
     *   usageOutcomeId: string,
     *   usageSummary: string
     * }} input
     */
    createRecord({
      authoritativeStateVersion,
      initiatingParticipantId,
      matchId,
      powerupDisplayName,
      powerupId,
      recordedAt,
      sequenceNumber,
      usageOutcomeId,
      usageSummary
    }) {
      return createOpponentUsageReviewRecord({
        authoritativeStateVersion,
        initiatingParticipantId,
        matchId,
        powerupId,
        recordedAt,
        reviewRecordId: `opponent-usage-review-${randomUUID()}`,
        reviewSummary: `${initiatingParticipantId} used ${powerupDisplayName}. ${usageSummary}`.trim(),
        sequenceNumber,
        usageOutcomeId
      });
    },

    /**
     * Sort review entries in authoritative outcome order.
     * @param {Array<ReturnType<import('../../models/matchPowerups/opponentUsageReviewRecord.js').createOpponentUsageReviewRecord>>} entries
     */
    sortRecords(entries) {
      return [...entries].sort((left, right) => {
        if (left.sequenceNumber === right.sequenceNumber) {
          return left.recordedAt.localeCompare(right.recordedAt);
        }

        return left.sequenceNumber - right.sequenceNumber;
      });
    }
  };
}
