/* Purpose: Normalize UC-15 reconnect-time summaries that replace missed live explicit feedback delivery. */

/**
 * Create one reconnect summary record for a missed live feedback event.
 * @param {{
 *   authoritativeStateVersion: number,
 *   feedbackOutcomeId: string,
 *   historyEntryId: string,
 *   outcomeType: 'full_effect' | 'partial_effect' | 'fallback_recovered',
 *   participantId: string,
 *   powerupId: string,
 *   publishedAt: string,
 *   reconnectSummaryId: string,
 *   summaryMessage: string
 * }} input
 */
export function createReconnectFeedbackSummary(input) {
  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  return {
    authoritativeStateVersion: input.authoritativeStateVersion,
    feedbackOutcomeId: input.feedbackOutcomeId,
    historyEntryId: input.historyEntryId,
    outcomeType: input.outcomeType,
    participantId: input.participantId,
    powerupId: input.powerupId,
    publishedAt: input.publishedAt,
    reconnectSummaryId: input.reconnectSummaryId,
    summaryMessage: input.summaryMessage
  };
}
