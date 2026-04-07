/* Purpose: Replace UC-16 missed live opponent notices with reconnect-time summaries in authoritative order. */

import { randomUUID } from 'node:crypto';
import { createReconnectOpponentUsageSummary } from '../../models/matchPowerups/reconnectOpponentUsageSummary.js';

/**
 * Create reconnect-summary helpers for opponent usage visibility.
 */
export function createOpponentUsageReconnectService() {
  return {
    /**
     * Replace missed live notices for one participant with reconnect summaries.
     * @param {{
     *   deliveryRecords: Array<ReturnType<import('../../models/matchPowerups/opponentUsageDeliveryRecord.js').createOpponentUsageDeliveryRecord>>,
     *   outcomesById: Map<string, ReturnType<import('../../models/matchPowerups/opponentPowerupUsageOutcome.js').createOpponentPowerupUsageOutcome>>,
     *   participantId: string,
     *   publishedAt: string
     * }} input
     */
    createSummaries({
      deliveryRecords,
      outcomesById,
      participantId,
      publishedAt
    }) {
      const summaries = [];

      for (const deliveryRecord of deliveryRecords) {
        if (deliveryRecord.recipientParticipantId !== participantId) {
          continue;
        }

        if (
          deliveryRecord.deliveryMode !== 'live_notice' ||
          deliveryRecord.deliveryStatus !== 'missed_due_to_disconnect'
        ) {
          continue;
        }

        const outcome = outcomesById.get(deliveryRecord.usageOutcomeId);
        if (!outcome) {
          continue;
        }

        const actorLabel =
          typeof outcome.initiatingParticipantDisplayName === 'string' &&
          outcome.initiatingParticipantDisplayName.trim().length > 0
            ? outcome.initiatingParticipantDisplayName.trim()
            : outcome.initiatingParticipantId;

        const summary = createReconnectOpponentUsageSummary({
          authoritativeStateVersion: outcome.authoritativeStateVersion,
          initiatingParticipantId: outcome.initiatingParticipantId,
          ...(actorLabel.length > 0 ? { initiatingParticipantDisplayName: actorLabel } : {}),
          participantId,
          powerupId: outcome.powerupId,
          publishedAt,
          reconnectSummaryId: `opponent-usage-reconnect-${randomUUID()}`,
          sequenceNumber: outcome.sequenceNumber,
          summaryMessage: `${actorLabel} used ${outcome.powerupId}. ${outcome.effectSummary}`.trim(),
          usageOutcomeId: outcome.usageOutcomeId
        });

        deliveryRecord.deliveryMode = 'reconnect_summary';
        deliveryRecord.deliveryStatus = 'replaced_by_summary';
        deliveryRecord.deliveredAt = publishedAt;
        deliveryRecord.recipientRole = 'reconnecting_opponent';

        summaries.push(summary);
      }

      return summaries.sort((left, right) => left.sequenceNumber - right.sequenceNumber);
    }
  };
}
