/* Purpose: Capture authoritative UC-13 powerup state transitions and affected participants per state version. */

/**
 * Create one authoritative powerup state-change record.
 * @param {{
 *   affectedParticipantIds: string[],
 *   createdAt: string,
 *   effectSummary: string,
 *   matchId: string,
 *   stateVersion: number,
 *   triggeringActivationOutcomeId: string
 * }} input
 */
export function createAuthoritativePowerupStateChange(input) {
  if (!Number.isInteger(input.stateVersion) || input.stateVersion < 0) {
    throw new TypeError('stateVersion must be a non-negative integer.');
  }

  return {
    affectedParticipantIds: [...input.affectedParticipantIds],
    createdAt: input.createdAt,
    effectSummary: input.effectSummary,
    matchId: input.matchId,
    stateVersion: input.stateVersion,
    triggeringActivationOutcomeId: input.triggeringActivationOutcomeId
  };
}
