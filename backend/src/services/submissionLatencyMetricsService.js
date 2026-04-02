/* Purpose: Track UC-45 duplicate-feedback latency evidence (SC-006). */

function percentile(sortedValues, percentileValue) {
  if (sortedValues.length === 0) {
    return null;
  }
  const index = Math.ceil((percentileValue / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, Math.min(sortedValues.length - 1, index))];
}

/**
 * Create the submission latency metrics service.
 */
export function createSubmissionLatencyMetricsService() {
  const records = [];

  return {
    recordDuplicateLatency({ receivedAt, resolvedAt, submissionId }) {
      const elapsedMs = Date.parse(resolvedAt) - Date.parse(receivedAt);
      records.push({
        elapsedMs,
        receivedAt,
        resolvedAt,
        submissionId
      });
      return elapsedMs;
    },
    listDuplicateLatencies() {
      return records.map((record) => ({ ...record }));
    },
    summarizeDuplicateLatency({ percentile: percentileValue = 95 } = {}) {
      const values = records.map((record) => record.elapsedMs).sort((a, b) => a - b);
      return {
        count: values.length,
        percentile: percentileValue,
        percentileValue: percentile(values, percentileValue)
      };
    }
  };
}
