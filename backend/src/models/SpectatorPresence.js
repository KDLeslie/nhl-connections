/* Purpose: Normalize UC-20 friend presence snapshots for spectate invite decisions. */

/**
 * Create a stable spectator-presence snapshot.
 * @param {{
 *   displayName: string,
 *   isOnline: boolean,
 *   lastSeenAt?: string | null,
 *   pushAvailable?: boolean,
 *   userId: string
 * }} options
 */
export function createSpectatorPresence({
  displayName,
  isOnline,
  lastSeenAt = null,
  pushAvailable = true,
  userId
}) {
  return {
    displayName,
    isOnline,
    lastSeenAt,
    pushAvailable,
    userId
  };
}
