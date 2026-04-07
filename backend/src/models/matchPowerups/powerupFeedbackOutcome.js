/* Purpose: Normalize UC-15 authoritative powerup feedback outcomes for live delivery, reconnect sync, and history consistency. */

const VALID_OUTCOME_TYPES = new Set(['full_effect', 'partial_effect', 'fallback_recovered']);

/**
 * Create one authoritative powerup feedback outcome record.
 * @param {{
 *   activationRequestId: string,
 *   authoritativeStateVersion: number,
 *   createdAt: string,
 *   effectSummary: string,
 *   feedbackOutcomeId: string,
 *   hasPartialEffect?: boolean,
 *   headlineMessage: string,
 *   initiatingParticipantId: string,
 *   initiatingParticipantDisplayName?: string,
 *   matchId: string,
 *   outcomeType: 'full_effect' | 'partial_effect' | 'fallback_recovered',
 *   powerupId: string
 * }} input
 */
export function createPowerupFeedbackOutcome(input) {
  if (!VALID_OUTCOME_TYPES.has(input.outcomeType)) {
    throw new TypeError('outcomeType must be one of: full_effect, partial_effect, fallback_recovered.');
  }

  if (!Number.isInteger(input.authoritativeStateVersion) || input.authoritativeStateVersion < 0) {
    throw new TypeError('authoritativeStateVersion must be a non-negative integer.');
  }

  if (input.outcomeType === 'partial_effect' && input.hasPartialEffect !== true) {
    throw new TypeError('partial_effect outcomes must include partial-effect details.');
  }

  return {
    activationRequestId: input.activationRequestId,
    authoritativeStateVersion: input.authoritativeStateVersion,
    createdAt: input.createdAt,
    effectSummary: input.effectSummary,
    feedbackOutcomeId: input.feedbackOutcomeId,
    headlineMessage: input.headlineMessage,
    initiatingParticipantId: input.initiatingParticipantId,
    ...(typeof input.initiatingParticipantDisplayName === 'string' &&
    input.initiatingParticipantDisplayName.trim().length > 0
      ? { initiatingParticipantDisplayName: input.initiatingParticipantDisplayName.trim() }
      : {}),
    matchId: input.matchId,
    outcomeType: input.outcomeType,
    powerupId: input.powerupId
  };
}
