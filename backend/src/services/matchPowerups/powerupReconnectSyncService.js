/* Purpose: Generate UC-15 reconnect-time summaries that replace missed live explicit feedback messages. */

import { randomUUID } from 'node:crypto';
import { createReconnectFeedbackSummary } from '../../models/matchPowerups/reconnectFeedbackSummary.js';

/**
 * Create reconnect-summary synchronization helpers for UC-15.
 * @param {{
 *   clock: { now: () => Date },
 *   matchPowerupFeedbackGateway: ReturnType<import('../../realtime/matchPowerupFeedbackGateway.js').createMatchPowerupFeedbackGateway>
 * }} options
 */
export function createPowerupReconnectSyncService({
  clock,
  matchPowerupFeedbackGateway
}) {
  return {
    /**
     * Replace missed live explicit delivery records with reconnect summaries for one participant.
     * @param {{
     *   deliveryRecords: Array<ReturnType<import('../../models/matchPowerups/feedbackDeliveryRecord.js').createFeedbackDeliveryRecord>>,
     *   historyEntriesByOutcomeId: Map<string, ReturnType<import('../../models/matchPowerups/powerupHistoryEntry.js').createPowerupHistoryEntry>>,
     *   matchId: string,
     *   outcomesById: Map<string, ReturnType<import('../../models/matchPowerups/powerupFeedbackOutcome.js').createPowerupFeedbackOutcome>>,
     *   participantId: string
     * }} input
     */
    createSummaries({
      deliveryRecords,
      historyEntriesByOutcomeId,
      matchId,
      outcomesById,
      participantId
    }) {
      const nowIso = clock.now().toISOString();
      const summaries = [];

      for (const deliveryRecord of deliveryRecords) {
        if (deliveryRecord.recipientParticipantId !== participantId) {
          continue;
        }

        if (
          deliveryRecord.deliveryMode !== 'live_explicit_message' ||
          deliveryRecord.deliveryStatus !== 'missed_due_to_disconnect'
        ) {
          continue;
        }

        const outcome = outcomesById.get(deliveryRecord.feedbackOutcomeId);
        if (!outcome) {
          continue;
        }

        const historyEntry = historyEntriesByOutcomeId.get(deliveryRecord.feedbackOutcomeId);
        if (!historyEntry) {
          continue;
        }

        const summaryMessage = `${outcome.headlineMessage} ${outcome.effectSummary}`.trim();
        const summary = createReconnectFeedbackSummary({
          authoritativeStateVersion: outcome.authoritativeStateVersion,
          feedbackOutcomeId: outcome.feedbackOutcomeId,
          historyEntryId: historyEntry.historyEntryId,
          outcomeType: outcome.outcomeType,
          participantId,
          powerupId: outcome.powerupId,
          publishedAt: nowIso,
          reconnectSummaryId: `reconnect-${randomUUID()}`,
          summaryMessage
        });

        deliveryRecord.deliveryMode = 'reconnect_summary';
        deliveryRecord.deliveryStatus = 'replaced_by_reconnect_summary';
        deliveryRecord.deliveredAt = nowIso;

        matchPowerupFeedbackGateway.publishReconnectSummary({
          matchId,
          participantId,
          summary: structuredClone(summary)
        });
        summaries.push(summary);
      }

      return summaries.sort(
        (left, right) => left.authoritativeStateVersion - right.authoritativeStateVersion
      );
    }
  };
}
