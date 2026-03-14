/* Purpose: Capture secret-safe operational events for guest-session lifecycle observability. */

/**
 * Redact potentially sensitive values before they are stored in observability state.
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
          loweredKey.includes('credential') ||
          loweredKey.includes('password') ||
          loweredKey.includes('secret') ||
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
 * Create an in-memory operational-event store for guest-session flows.
 */
export function createGuestOperationalEventModel() {
  const events = [];

  return {
    countAll() {
      return events.length;
    },
    listEvents() {
      return events.map((event) => structuredClone(event));
    },
    /**
     * Persist one operational event with sanitized metadata.
     * @param {{
     *   eventId: string,
     *   eventType: string,
     *   guestSessionId?: string | null,
     *   identityKey?: string | null,
     *   metadata?: Record<string, unknown>,
     *   occurredAt: string
     * }} event
     */
    record(event) {
      events.push({
        ...event,
        metadata: sanitizeValue(event.metadata ?? {})
      });
    },
    reset() {
      events.length = 0;
    }
  };
}
