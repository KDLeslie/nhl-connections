/* Purpose: Normalize UC-16 reconnect-time opponent usage summaries that replace missed live notices. */

const EXACT_INVENTORY_DISCLOSURE_PATTERN = /remaining(?:\s+\w+){0,3}\s*(?:uses?|count)?\s*[:=]?\s*\d+/i;

/**
 * Create one reconnect summary record.
 * @param {{
 *   authoritativeStateVersion: number,
 *   initiatingParticipantId: string,
 *   initiatingParticipantDisplayName?: string,
 *   participantId: string,
 *   powerupId: string,
 *   publishedAt: string,
 *   reconnectSummaryId: string,
 *   sequenceNumber: number,
 *   summaryMessage: string,
 *   usageOutcomeId: string
 * }} input
 */
export function createReconnectOpponentUsageSummary(input) {
  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  if (!Number.isInteger(input.sequenceNumber) || input.sequenceNumber < 1) {
    throw new TypeError('sequenceNumber must be a positive integer.');
  }

  if (EXACT_INVENTORY_DISCLOSURE_PATTERN.test(input.summaryMessage)) {
    throw new TypeError('summaryMessage must not disclose exact remaining opponent inventory counts.');
  }

  return {
    authoritativeStateVersion: input.authoritativeStateVersion,
    initiatingParticipantId: input.initiatingParticipantId,
    ...(typeof input.initiatingParticipantDisplayName === 'string' &&
    input.initiatingParticipantDisplayName.trim().length > 0
      ? { initiatingParticipantDisplayName: input.initiatingParticipantDisplayName.trim() }
      : {}),
    participantId: input.participantId,
    powerupId: input.powerupId,
    publishedAt: input.publishedAt,
    reconnectSummaryId: input.reconnectSummaryId,
    sequenceNumber: input.sequenceNumber,
    summaryMessage: input.summaryMessage,
    usageOutcomeId: input.usageOutcomeId
  };
}
