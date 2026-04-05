/* Purpose: Publish UC-46 timeout outcome events with delivery timing metadata. */

/**
 * Create the timeout outcome gateway.
 * @param {{
 *   matchEventPublisher: ReturnType<import('./matchEventPublisher.js').createMatchEventPublisher>
 * }} options
 */
export function createTimeoutOutcomeGateway({ matchEventPublisher }) {
  return {
    listPublishedEvents(matchId) {
      return matchEventPublisher.listPublishedEvents({
        channel: 'outcomes',
        matchId
      });
    },
    publishTimeoutOutcome({
      deliveryDeadlineMs,
      deliveryLatencyMs,
      matchId,
      outcome
    }) {
      return matchEventPublisher.publish({
        channel: 'outcomes',
        eventType: 'timeout_outcome_applied',
        matchId,
        payload: {
          deliveryDeadlineMs,
          deliveryLatencyMs,
          eventType: 'timeout_outcome_applied',
          losingParticipantId: outcome.losingParticipantId,
          matchId,
          outcomeReason: outcome.outcomeReason,
          resolutionFinalizedAt: outcome.resolutionFinalizedAt,
          triggerTurnId: outcome.triggerTurnId,
          triggeredAt: outcome.triggeredAt,
          winningParticipantId: outcome.winningParticipantId ?? null
        }
      });
    }
  };
}
