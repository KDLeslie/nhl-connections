/* Purpose: Normalize UC-16 non-live review records for successful opponent usage outcomes. */

const EXACT_INVENTORY_DISCLOSURE_PATTERN = /remaining(?:\s+\w+){0,3}\s*(?:uses?|count)?\s*[:=]?\s*\d+/i;

/**
 * Create one non-live review record for a successful opponent usage outcome.
 * @param {{
 *   authoritativeStateVersion: number,
 *   initiatingParticipantId: string,
 *   initiatingParticipantDisplayName?: string,
 *   matchId: string,
 *   powerupId: string,
 *   recordedAt: string,
 *   reviewRecordId: string,
 *   reviewSummary: string,
 *   sequenceNumber: number,
 *   usageOutcomeId: string
 * }} input
 */
export function createOpponentUsageReviewRecord(input) {
  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  if (!Number.isInteger(input.sequenceNumber) || input.sequenceNumber < 1) {
    throw new TypeError('sequenceNumber must be a positive integer.');
  }

  if (EXACT_INVENTORY_DISCLOSURE_PATTERN.test(input.reviewSummary)) {
    throw new TypeError('reviewSummary must not disclose exact remaining opponent inventory counts.');
  }

  return {
    authoritativeStateVersion: input.authoritativeStateVersion,
    initiatingParticipantId: input.initiatingParticipantId,
    ...(typeof input.initiatingParticipantDisplayName === 'string' &&
    input.initiatingParticipantDisplayName.trim().length > 0
      ? { initiatingParticipantDisplayName: input.initiatingParticipantDisplayName.trim() }
      : {}),
    matchId: input.matchId,
    powerupId: input.powerupId,
    recordedAt: input.recordedAt,
    reviewRecordId: input.reviewRecordId,
    reviewSummary: input.reviewSummary,
    sequenceNumber: input.sequenceNumber,
    usageOutcomeId: input.usageOutcomeId
  };
}
