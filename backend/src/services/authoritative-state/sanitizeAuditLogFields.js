/* Purpose: Redact secrets and credentials before UC-43 suspicious-audit records are stored. */

const REDACTED_KEYS = ['authorization', 'password', 'secret', 'token'];

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeValue(entry));
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      REDACTED_KEYS.some((candidate) => key.toLowerCase().includes(candidate))
        ? '[REDACTED]'
        : sanitizeValue(entry)
    ])
  );
}

/**
 * Sanitize one audit payload.
 * @param {Record<string, unknown>} payload
 */
export function sanitizeAuditLogFields(payload = {}) {
  return sanitizeValue(payload);
}

