/* Purpose: Normalize accepted and rejected UC-13 activation outcomes into consistent API-facing runtime records. */

const VALID_OUTCOMES = new Set([
  'accepted',
  'rejected_conflict',
  'rejected_match_state',
  'rejected_no_uses',
  'rejected_target',
  'rejected_timing'
]);

/**
 * Create one powerup activation outcome record.
 * @param {{
 *   activationOutcomeId: string,
 *   activationRequestId: string,
 *   appliedStateVersion?: number | null,
 *   matchId: string,
 *   outcome: 'accepted' | 'rejected_no_uses' | 'rejected_timing' | 'rejected_target' | 'rejected_match_state' | 'rejected_conflict',
 *   participantId: string,
 *   playerMessage: string,
 *   resolvedAt: string
 * }} input
 */
export function createPowerupActivationOutcome(input) {
  if (!VALID_OUTCOMES.has(input.outcome)) {
    throw new TypeError('outcome must be one of the UC-13 supported activation outcomes.');
  }

  if (
    input.appliedStateVersion != null &&
    (!Number.isInteger(input.appliedStateVersion) || input.appliedStateVersion < 0)
  ) {
    throw new TypeError('appliedStateVersion must be null or a non-negative integer.');
  }

  if (input.outcome === 'accepted' && input.appliedStateVersion == null) {
    throw new TypeError('accepted outcomes must include appliedStateVersion.');
  }

  if (input.outcome !== 'accepted' && input.appliedStateVersion != null) {
    throw new TypeError('rejected outcomes must not include appliedStateVersion.');
  }

  return {
    activationOutcomeId: input.activationOutcomeId,
    activationRequestId: input.activationRequestId,
    appliedStateVersion: input.appliedStateVersion ?? null,
    matchId: input.matchId,
    outcome: input.outcome,
    participantId: input.participantId,
    playerMessage: input.playerMessage,
    resolvedAt: input.resolvedAt
  };
}
