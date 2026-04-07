/* Purpose: Create UC-15 fallback recovery records and corrected summaries when malformed feedback payloads occur. */

import { randomUUID } from 'node:crypto';
import { createFallbackRecoveryRecord } from '../../models/matchPowerups/fallbackRecoveryRecord.js';

/**
 * Create fallback-recovery helper service for UC-15.
 * @param {{
 *   clock: { now: () => Date },
 *   matchPowerupFeedbackGateway: ReturnType<import('../../realtime/matchPowerupFeedbackGateway.js').createMatchPowerupFeedbackGateway>
 * }} options
 */
export function createPowerupFallbackRecoveryService({
  clock,
  matchPowerupFeedbackGateway
}) {
  return {
    /**
     * Build or reuse one fallback recovery record for a participant and outcome.
     * @param {{
     *   correctedSummaryMessage: string,
     *   existingRecord?: ReturnType<import('../../models/matchPowerups/fallbackRecoveryRecord.js').createFallbackRecoveryRecord> | null,
     *   failureReason: 'malformed_payload' | 'incomplete_payload',
     *   feedbackOutcomeId: string,
     *   matchId: string,
     *   participantId: string,
     *   reconciledStateVersion: number
     * }} input
     */
    createOrReuse({
      correctedSummaryMessage,
      existingRecord = null,
      failureReason,
      feedbackOutcomeId,
      matchId,
      participantId,
      reconciledStateVersion
    }) {
      if (existingRecord?.refreshStatus === 'reconciled') {
        return existingRecord;
      }

      const fallbackRecord = createFallbackRecoveryRecord({
        correctedSummaryMessage,
        failureReason,
        fallbackNoticeText: 'A powerup outcome was received with incomplete details. The latest state was restored.',
        fallbackRecoveryId: `fallback-${randomUUID()}`,
        feedbackOutcomeId,
        recipientParticipantId: participantId,
        recoveredAt: clock.now().toISOString(),
        reconciledStateVersion,
        refreshStatus: 'reconciled',
        stalePresentationCleared: true
      });

      matchPowerupFeedbackGateway.publishFallbackRecovery({
        correctedSummaryMessage,
        fallbackNoticeText: fallbackRecord.fallbackNoticeText,
        feedbackOutcomeId,
        matchId,
        participantId,
        reconciledStateVersion
      });

      return fallbackRecord;
    }
  };
}
