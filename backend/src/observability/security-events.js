/* Purpose: Capture redacted security and abuse-monitoring events for the registration flow. */

/**
 * Remove sensitive values from event metadata before it is persisted or asserted in tests.
 * @param {unknown} value
 * @returns {unknown}
 */
function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => {
        const loweredKey = key.toLowerCase();
        if (
          loweredKey.includes('password') ||
          loweredKey.includes('secret') ||
          loweredKey.includes('code') ||
          loweredKey.includes('token')
        ) {
          return [key, '[REDACTED]'];
        }

        return [key, sanitizeValue(item)];
      })
    );
  }

  return value;
}

/**
 * Create a redaction-aware event logger.
 */
export function createSecurityEventLogger() {
  const events = [];

  return {
    /**
     * Record a security event for the registration flow.
     * @param {{ eventType: string, identityKey: string, occurredAt: string, metadata?: Record<string, unknown> }} event
     */
    record(event) {
      events.push({
        ...event,
        metadata: sanitizeValue(event.metadata ?? {})
      });
    },
    listEvents() {
      return events.map((event) => structuredClone(event));
    },
    reset() {
      events.length = 0;
    }
  };
}
