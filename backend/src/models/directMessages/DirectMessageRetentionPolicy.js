/* Purpose: Centralize the deterministic direct-message retention, dedupe, and rate-limit policy values. */

/**
 * Create a stable direct-message policy snapshot.
 * @param {{
 *   dedupeWindowSeconds?: number,
 *   maxMessageLength?: number,
 *   rateLimitMaxAccepted?: number,
 *   rateLimitWindowSeconds?: number,
 *   retentionDays?: number
 * }} options
 */
export function createDirectMessageRetentionPolicy({
  dedupeWindowSeconds = 600,
  maxMessageLength = 500,
  rateLimitMaxAccepted = 20,
  rateLimitWindowSeconds = 60,
  retentionDays = 365
} = {}) {
  return {
    dedupeWindowSeconds,
    maxMessageLength,
    rateLimitMaxAccepted,
    rateLimitWindowSeconds,
    retentionDays
  };
}

/**
 * Calculate the retention expiry timestamp for an accepted message.
 * @param {{
 *   acceptedAt: string,
 *   retentionDays: number
 * }} options
 */
export function calculateRetentionExpiresAt({ acceptedAt, retentionDays }) {
  return new Date(new Date(acceptedAt).getTime() + retentionDays * 24 * 60 * 60 * 1000).toISOString();
}

