/* Purpose: Deliver UC-46 timeout results within the required dissemination deadline. */
import { TIMEOUT_RESULT_DELIVERY_DEADLINE_MS } from './timeoutResultPolicy.js';

/**
 * Create the timeout-result delivery service.
 * @param {{
 *   clock?: { now: () => Date },
 *   timeoutOutcomeGateway: ReturnType<import('../../realtime/timeoutOutcomeGateway.js').createTimeoutOutcomeGateway>
 * }} options
 */
export function createTimeoutResultDeliveryService({
  clock = {
    now: () => new Date()
  },
  timeoutOutcomeGateway
}) {
  return {
    deliverOutcome({ match, outcome }) {
      const resolutionFinalizedAt = new Date(outcome.resolutionFinalizedAt);
      const recipients = match.participants ?? [];
      const records = [];

      for (const participant of recipients) {
        const deliveredAt = clock.now();
        const deliveryLatencyMs = Math.max(
          0,
          deliveredAt.getTime() - resolutionFinalizedAt.getTime()
        );

        timeoutOutcomeGateway.publishTimeoutOutcome({
          deliveryDeadlineMs: TIMEOUT_RESULT_DELIVERY_DEADLINE_MS,
          deliveryLatencyMs,
          matchId: match.matchId,
          outcome
        });

        records.push({
          deliveredAt: deliveredAt.toISOString(),
          deliveryLatencyMs,
          matchId: match.matchId,
          recipientParticipantId: participant.participantId,
          resolutionFinalizedAt: outcome.resolutionFinalizedAt
        });
      }

      return records;
    }
  };
}
