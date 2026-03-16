/* Purpose: Shape privacy-safe friend-presence summaries for the UC-21 friends list. */

/**
 * Create a privacy-safe friend summary for friends list responses.
 * @param {{
 *   activity?: string | null,
 *   isOnline: boolean,
 *   lastSeenAt?: string | null,
 *   userId: string,
 *   username: string
 * }} options
 */
export function createFriendPresenceSummary({
  activity = null,
  isOnline,
  lastSeenAt = null,
  userId,
  username
}) {
  return {
    activity,
    isOnline: Boolean(isOnline),
    lastSeenAt,
    userId,
    username
  };
}

