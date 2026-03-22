/* Purpose: Model ranked matchmaking search-band policy state and expansion helpers for UC-28. */

export const MATCHMAKING_ACTIVE_BAND_STATE = Object.freeze({
  EXPANDED: 'expanded',
  INITIAL: 'initial'
});

/**
 * Create one ranked matchmaking search policy record.
 * @param {{
 *   activeBandLevel?: number,
 *   connectionConstraintProfile?: string,
 *   expansionBandStep?: number,
 *   expansionEligible?: boolean,
 *   expansionIntervalSeconds?: number,
 *   initialBandValue?: number,
 *   lastExpandedAt?: string | null,
 *   policyId: string,
 *   preferProvisionalOpponents?: boolean,
 *   provisionalPolicyApplied?: boolean,
 *   requestId: string
 * }} options
 */
export function createMatchmakingSearchPolicy({
  activeBandLevel = 0,
  allowEstablishedFallback = true,
  connectionConstraintProfile = 'default',
  expansionBandStep = 50,
  expansionEligible = true,
  expansionIntervalSeconds = 10,
  initialBandValue = 100,
  lastExpandedAt = null,
  policyId,
  preferProvisionalOpponents = false,
  provisionalPolicyApplied = false,
  requestId
}) {
  return {
    activeBandLevel,
    activeBandState:
      activeBandLevel > 0
        ? MATCHMAKING_ACTIVE_BAND_STATE.EXPANDED
        : MATCHMAKING_ACTIVE_BAND_STATE.INITIAL,
    allowEstablishedFallback,
    connectionConstraintProfile,
    expansionBandStep,
    expansionEligible,
    expansionIntervalSeconds,
    initialBandValue,
    lastExpandedAt,
    policyId,
    preferProvisionalOpponents,
    provisionalPolicyApplied,
    requestId
  };
}

/**
 * Return the current max ELO delta for a policy.
 * @param {ReturnType<typeof createMatchmakingSearchPolicy>} policy
 */
export function readActiveBandValue(policy) {
  return Number(policy.initialBandValue) + Number(policy.activeBandLevel) * Number(policy.expansionBandStep);
}

/**
 * Derive the expected band level from queue elapsed time.
 * @param {ReturnType<typeof createMatchmakingSearchPolicy>} policy
 * @param {number} elapsedSeconds
 */
export function deriveBandLevelFromElapsedSeconds(policy, elapsedSeconds) {
  if (!policy.expansionEligible) {
    return Number(policy.activeBandLevel);
  }

  if (elapsedSeconds <= 0) {
    return Number(policy.activeBandLevel);
  }

  return Math.max(
    Number(policy.activeBandLevel),
    Math.floor(elapsedSeconds / Number(policy.expansionIntervalSeconds))
  );
}
