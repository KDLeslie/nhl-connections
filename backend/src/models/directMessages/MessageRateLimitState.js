/* Purpose: Normalize persistent sender rate-limit state for direct-message abuse controls. */

/**
 * Create a stable sender rate-limit state snapshot.
 * @param {{
 *   acceptedMessageCount: number,
 *   blockedUntil?: string | null,
 *   senderId: string,
 *   windowEndsAt: string,
 *   windowStartedAt: string
 * }} options
 */
export function createMessageRateLimitState({
  acceptedMessageCount,
  blockedUntil = null,
  senderId,
  windowEndsAt,
  windowStartedAt
}) {
  return {
    acceptedMessageCount,
    blockedUntil,
    senderId,
    windowEndsAt,
    windowStartedAt
  };
}

