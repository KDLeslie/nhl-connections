/* Purpose: Resolve inviteable registered friends and their online/offline presence for UC-19. */
import {
  createFriendPresence,
  FRIEND_PRESENCE_STATUS
} from '../models/lobbyInvite.js';

function isActiveRegisteredAccount(account) {
  return account?.role === 'registered_user' && account?.status === 'active';
}

/**
 * Create the friend-presence lookup service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   playerAccountModel: ReturnType<import('../models/player-account.js').createPlayerAccountModel>,
 *   sessionPresenceService?: ReturnType<import('./auth/sessionPresenceService.js').createSessionPresenceService> | null,
 *   testControls?: { lobbyInvitePresenceFailuresRemaining?: number }
 * }} options
 */
export function createFriendPresenceService({
  authenticatedSessionModel,
  friendshipRepository = null,
  playerAccountModel,
  sessionPresenceService = null,
  testControls = {}
}) {
  function maybeFailLookup() {
    if (Number(testControls.lobbyInvitePresenceFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.lobbyInvitePresenceFailuresRemaining -= 1;
    throw new Error('FRIEND_PRESENCE_UNAVAILABLE');
  }

  function buildPresence(account, activeSessionsByAccountId) {
    const session = activeSessionsByAccountId.get(account.accountId) ?? null;
    return createFriendPresence({
      displayName: account.username,
      lastSeenAt: sessionPresenceService
        ? sessionPresenceService.getLastSeenAt(session)
        : session?.lastAuthenticatedAt ?? null,
      onlineStatus:
        (sessionPresenceService
          ? sessionPresenceService.isOnlineSession(session)
          : Boolean(session))
          ? FRIEND_PRESENCE_STATUS.ONLINE
          : FRIEND_PRESENCE_STATUS.OFFLINE,
      playerId: account.accountId
    });
  }

  return {
    getPresence(friendPlayerId) {
      maybeFailLookup();

      const account = playerAccountModel.findById(friendPlayerId);
      if (!isActiveRegisteredAccount(account)) {
        return null;
      }

      const activeSession = authenticatedSessionModel.findActiveByAccountId(friendPlayerId);
      return buildPresence(account, new Map(activeSession ? [[friendPlayerId, activeSession]] : []));
    },
    listFriends(sessionAccountId) {
      maybeFailLookup();

      const activeSessions = authenticatedSessionModel.listActive();
      const activeSessionsByAccountId = new Map(
        activeSessions.map((session) => [session.accountId, session])
      );
      const friendIds =
        friendshipRepository?.listFriendIdsByUser(sessionAccountId) ??
        playerAccountModel
          .listAll()
          .filter(
            (account) =>
              account.accountId !== sessionAccountId && isActiveRegisteredAccount(account)
          )
          .map((account) => account.accountId);

      return friendIds
        .map((friendId) => playerAccountModel.findById(friendId))
        .filter(isActiveRegisteredAccount)
        .map((account) => buildPresence(account, activeSessionsByAccountId))
        .sort((left, right) => left.displayName.localeCompare(right.displayName));
    }
  };
}
