/* Purpose: Normalize accepted/consumed/rejected UC-13 and UC-14 activation outcomes into consistent runtime records. */

const VALID_OUTCOMES = new Set([
  'accepted',
  'consumed',
  'rejected_conflict',
  'rejected_apply_validation',
  'rejected_match_state',
  'rejected_no_uses',
  'rejected_target',
  'rejected_timing',
  'rolled_back_after_failure'
]);

/**
 * Create one powerup activation outcome record.
 * @param {{
 *   activationOutcomeId: string,
 *   activationRequestId: string,
 *   appliedStateVersion?: number | null,
 *   matchId: string,
 *   outcome: 'accepted' | 'consumed' | 'rejected_no_uses' | 'rejected_apply_validation' | 'rejected_timing' | 'rejected_target' | 'rejected_match_state' | 'rejected_conflict' | 'rolled_back_after_failure',
 *   participantId: string,
 *   playerMessage: string,
 *   resolvedAt: string
 * }} input
 */
export function createPowerupActivationOutcome(input) {
  if (!VALID_OUTCOMES.has(input.outcome)) {
    throw new TypeError('outcome must be one of the supported activation outcomes.');
  }

  if (
    input.appliedStateVersion != null &&
    (!Number.isInteger(input.appliedStateVersion) || input.appliedStateVersion < 0)
  ) {
    throw new TypeError('appliedStateVersion must be null or a non-negative integer.');
  }

  const requiresStateVersion = input.outcome === 'accepted' || input.outcome === 'consumed';
  if (requiresStateVersion && input.appliedStateVersion == null) {
    throw new TypeError('accepted and consumed outcomes must include appliedStateVersion.');
  }

  if (!requiresStateVersion && input.appliedStateVersion != null) {
    throw new TypeError('non-applied outcomes must not include appliedStateVersion.');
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
