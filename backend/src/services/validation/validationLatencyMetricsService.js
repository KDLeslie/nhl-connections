/* Purpose: Measure UC-35 authoritative validation latency for accepted and rejected outcomes. */

function calculateDurationMilliseconds(startedAt, finishedAt) {
  return new Date(finishedAt).getTime() - new Date(startedAt).getTime();
}

/**
 * Create the latency metrics service.
 */
export function createValidationLatencyMetricsService() {
  const latencyMeasurements = [];

  return {
    listMeasurements() {
      return latencyMeasurements.map((measurement) => ({ ...measurement }));
    },
    recordOutcome({ outcome, receivedAt, submissionId, validatedAt }) {
      if (outcome !== 'accepted' && outcome !== 'rejected_no_evidence') {
        return null;
      }

      const measurement = {
        durationMilliseconds: calculateDurationMilliseconds(receivedAt, validatedAt),
        outcome,
        receivedAt,
        submissionId,
        validatedAt
      };
      latencyMeasurements.push(measurement);
      return { ...measurement };
    },
    summarize({ thresholdMilliseconds = 2000 } = {}) {
      const eligibleMeasurements = latencyMeasurements.filter(
        (measurement) =>
          measurement.outcome === 'accepted' || measurement.outcome === 'rejected_no_evidence'
      );
      const withinThresholdCount = eligibleMeasurements.filter(
        (measurement) => measurement.durationMilliseconds <= thresholdMilliseconds
      ).length;

      return {
        attemptCount: eligibleMeasurements.length,
        thresholdMilliseconds,
        withinThresholdCount,
        withinThresholdRate:
          eligibleMeasurements.length === 0 ? 0 : withinThresholdCount / eligibleMeasurements.length
      };
    }
  };
}
