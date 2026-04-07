/* Purpose: Normalize UC-16 authoritative opponent powerup usage outcomes for live delivery, reconnect recovery, and review consistency. */

const EXACT_INVENTORY_DISCLOSURE_PATTERN = /remaining(?:\s+\w+){0,3}\s*(?:uses?|count)?\s*[:=]?\s*\d+/i;

/**
 * Create one authoritative opponent powerup usage outcome.
 * @param {{
 *   activationRequestId: string,
 *   authoritativeStateVersion: number,
 *   createdAt: string,
 *   effectSummary: string,
 *   initiatingParticipantId: string,
 *   initiatingParticipantDisplayName?: string,
 *   matchId: string,
 *   powerupId: string,
 *   sequenceNumber: number,
 *   usageOutcomeId: string
 * }} input
 */
export function createOpponentPowerupUsageOutcome(input) {
  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  if (!Number.isInteger(input.sequenceNumber) || input.sequenceNumber < 1) {
    throw new TypeError('sequenceNumber must be a positive integer.');
  }

  if (EXACT_INVENTORY_DISCLOSURE_PATTERN.test(input.effectSummary)) {
    throw new TypeError('effectSummary must not disclose exact remaining opponent inventory counts.');
  }

  return {
    activationRequestId: input.activationRequestId,
    authoritativeStateVersion: input.authoritativeStateVersion,
    createdAt: input.createdAt,
    effectSummary: input.effectSummary,
    initiatingParticipantId: input.initiatingParticipantId,
    ...(typeof input.initiatingParticipantDisplayName === 'string' &&
    input.initiatingParticipantDisplayName.trim().length > 0
      ? { initiatingParticipantDisplayName: input.initiatingParticipantDisplayName.trim() }
      : {}),
    matchId: input.matchId,
    powerupId: input.powerupId,
    sequenceNumber: input.sequenceNumber,
    usageOutcomeId: input.usageOutcomeId
  };
}
