/* Purpose: Capture secure-login operational events while redacting credentials, codes, and tokens. */

/**
 * Remove sensitive values from nested auth event metadata.
 * @param {unknown} value
 * @returns {unknown}
 */
export function sanitizeAuthMetadata(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuthMetadata(item));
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

        return [key, sanitizeAuthMetadata(item)];
      })
    );
  }

  return value;
}

/**
 * Create a clone-safe auth operational event logger.
 */
export function createAuthOperationalEventLogger() {
  const events = [];

  return {
    /**
     * Persist a redacted auth event in memory.
     * @param {{
     *   accountId?: string | null,
     *   eventType: string,
     *   metadata?: Record<string, unknown>,
     *   occurredAt: string,
     *   sessionId?: string | null
     * }} event
     */
    record(event) {
      events.push({
        accountId: event.accountId ?? null,
        eventType: event.eventType,
        metadata: sanitizeAuthMetadata(event.metadata ?? {}),
        occurredAt: event.occurredAt,
        sessionId: event.sessionId ?? null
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
