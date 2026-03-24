/* Purpose: Adapt the shared friends presence lookup into UC-20 spectator presence snapshots. */
import { createSpectatorPresence } from '../../models/SpectatorPresence.js';

function toSpectatorPresence(presence) {
  if (!presence) {
    return null;
  }

  return createSpectatorPresence({
    displayName: presence.displayName,
    isOnline: presence.onlineStatus === 'online',
    lastSeenAt: presence.lastSeenAt,
    pushAvailable: presence.pushAvailable !== false,
    userId: presence.playerId
  });
}

/**
 * Create the UC-20 friends presence adapter.
 * @param {{
 *   friendPresenceService: {
 *     getPresence: (friendUserId: string) => Record<string, unknown> | null,
 *     listFriends: (sessionAccountId: string) => Array<Record<string, unknown>>
 *   }
 * }} options
 */
export function createFriendsPresenceService({ friendPresenceService }) {
  return {
    getPresence(friendUserId) {
      return toSpectatorPresence(friendPresenceService.getPresence(friendUserId));
    },
    listFriends(sessionAccountId) {
      return friendPresenceService.listFriends(sessionAccountId).map(toSpectatorPresence);
    }
  };
}
