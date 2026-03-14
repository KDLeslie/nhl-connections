/* Purpose: Track minute-bucketed registration counters required by observability requirements. */

/**
 * Convert a timestamp into a stable 1-minute aggregation key.
 * @param {Date} date
 */
function getMinuteKey(date) {
  return new Date(Math.floor(date.getTime() / 60000) * 60000).toISOString();
}

/**
 * Create in-memory counters for registration outcomes.
 */
export function createRegistrationMetrics() {
  const buckets = new Map();

  /**
   * Increment an event counter within the appropriate 1-minute bucket.
   * @param {string} eventType
   * @param {Date} occurredAt
   * @param {string} category
   */
  function increment(eventType, occurredAt, category = 'all') {
    const bucketKey = getMinuteKey(occurredAt);
    const bucket = buckets.get(bucketKey) ?? {};
    const compositeKey = `${eventType}:${category}`;
    bucket[compositeKey] = (bucket[compositeKey] ?? 0) + 1;
    buckets.set(bucketKey, bucket);
  }

  return {
    recordValidationFailure(category, occurredAt) {
      increment('validation_failure', occurredAt, category);
    },
    recordThrottleActivation(occurredAt) {
      increment('throttle_activation', occurredAt);
    },
    recordIdempotentSuppression(occurredAt) {
      increment('idempotent_suppressed', occurredAt);
    },
    recordCreationFailure(occurredAt) {
      increment('creation_failed', occurredAt);
    },
    recordSuccessfulRegistration(occurredAt) {
      increment('registration_success', occurredAt);
    },
    getBucket(date) {
      const key = getMinuteKey(date);
      return { ...(buckets.get(key) ?? {}) };
    },
    snapshot() {
      return Array.from(buckets.entries()).map(([minute, counts]) => ({
        minute,
        counts: { ...counts }
      }));
    }
  };
}
