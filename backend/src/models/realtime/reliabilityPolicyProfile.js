/* Purpose: Define the fixed UC-40 degraded-network reliability policy and review model. */

export const UC40_RELIABILITY_POLICY = Object.freeze({
  degradationWindowMinutes: 5,
  requiredAuthoritativeConsistencyPercent: 100,
  requiredComplianceRatePercent: 95,
  resyncTargetSeconds: 10
});

/**
 * Create the fixed UC-40 reliability policy profile.
 */
export function createReliabilityPolicyProfile() {
  return {
    ...UC40_RELIABILITY_POLICY,
    policyId: 'uc40-default-policy'
  };
}

/**
 * Create one reliability review summary.
 * @param {{
 *   authoritativeConsistencyRatePercent: number,
 *   degradedIntervalObservedMinutes: number,
 *   evaluatedAt: string,
 *   matchId: string,
 *   resyncWithinTargetRatePercent: number
 * }} input
 */
export function createMatchReliabilityReview(input) {
  return {
    authoritativeConsistencyRatePercent: input.authoritativeConsistencyRatePercent,
    degradedIntervalObservedMinutes: input.degradedIntervalObservedMinutes,
    evaluatedAt: input.evaluatedAt,
    matchId: input.matchId,
    policy: createReliabilityPolicyProfile(),
    policyCompliant:
      input.resyncWithinTargetRatePercent >= UC40_RELIABILITY_POLICY.requiredComplianceRatePercent &&
      input.authoritativeConsistencyRatePercent >=
        UC40_RELIABILITY_POLICY.requiredAuthoritativeConsistencyPercent,
    resyncWithinTargetRatePercent: input.resyncWithinTargetRatePercent
  };
}
