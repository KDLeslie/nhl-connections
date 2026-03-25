/* Purpose: Aggregate UC-40 degraded-network and outage-recovery reliability summaries for review APIs. */
import {
  createMatchReliabilityReview,
  createReliabilityPolicyProfile
} from '../../models/realtime/reliabilityPolicyProfile.js';

/**
 * Create the reliability-summary aggregation service.
 */
export function createReliabilitySummaryService() {
  const policy = createReliabilityPolicyProfile();

  return {
    summarize({ match }) {
      const degradedSessions = match.metrics.degradedNetworkRecoveries;
      const outageSessions = match.metrics.outageRecoveryDurationsMs;
      const withinTargetCount = degradedSessions.filter((durationMs) => durationMs <= 10000).length;
      const degradedRate =
        degradedSessions.length === 0 ? 100 : (withinTargetCount / degradedSessions.length) * 100;
      const authoritativeConsistencyRatePercent =
        match.metrics.authoritativeConsistencyViolations === 0 ? 100 : 0;

      return {
        matchId: match.matchId,
        observed: {
          authoritativeConsistencyRatePercent,
          outageRecoveryWithin3SecondsRatePercent:
            outageSessions.length === 0
              ? 100
              : (outageSessions.filter((durationMs) => durationMs <= 3000).length /
                  outageSessions.length) *
                100,
          outageRecoveryWithin5SecondsRatePercent:
            outageSessions.length === 0
              ? 100
              : (outageSessions.filter((durationMs) => durationMs <= 5000).length /
                  outageSessions.length) *
                100,
          resyncWithinTargetRatePercent: degradedRate
        },
        policy,
        policyCompliant:
          degradedRate >= policy.requiredComplianceRatePercent &&
          authoritativeConsistencyRatePercent >=
            policy.requiredAuthoritativeConsistencyPercent,
        review: createMatchReliabilityReview({
          authoritativeConsistencyRatePercent,
          degradedIntervalObservedMinutes:
            match.metrics.degradedIntervalsMinutes.at(-1) ?? policy.degradationWindowMinutes,
          evaluatedAt: match.state.updatedAt ?? match.createdAt,
          matchId: match.matchId,
          resyncWithinTargetRatePercent: degradedRate
        })
      };
    }
  };
}
