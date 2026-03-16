/* Purpose: Load privacy-safe friends list and pending request inbox views for UC-21. */
import { createFriendPresenceSummary } from '../../models/FriendPresence.js';
import { createFriendsUnavailableError } from '../../api/errors/friendsErrors.js';

function isActiveRegisteredAccount(account) {
  return account?.role === 'registered_user' && account?.status === 'active';
}

/**
 * Create the friends-list service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   friendRequestExpiryWorker: ReturnType<import('./friendRequestExpiryWorker.js').createFriendRequestExpiryWorker>,
 *   friendRequestRepository: ReturnType<import('./friendRequestRepository.js').createFriendRequestRepository>,
 *   friendshipRepository: ReturnType<import('./friendshipRepository.js').createFriendshipRepository>,
 *   friendsMetrics?: ReturnType<import('./friendsMetrics.js').createFriendsMetrics> | null,
 *   playerAccountModel: ReturnType<import('../../models/player-account.js').createPlayerAccountModel>,
 *   testControls?: { friendsServiceFailuresRemaining?: number }
 * }} options
 */
export function createFriendsListService({
  authenticatedSessionModel,
  friendRequestExpiryWorker,
  friendRequestRepository,
  friendshipRepository,
  friendsMetrics = null,
  playerAccountModel,
  testControls = {}
}) {
  function maybeFailService() {
    if (Number(testControls.friendsServiceFailuresRemaining ?? 0) <= 0) {
      return;
    }

    testControls.friendsServiceFailuresRemaining -= 1;
    throw createFriendsUnavailableError();
  }

  function buildFriendSummary(friendUserId) {
    const account = playerAccountModel.findById(friendUserId);
    if (!isActiveRegisteredAccount(account)) {
      return null;
    }

    const activeSession = authenticatedSessionModel.findActiveByAccountId(friendUserId);
    return createFriendPresenceSummary({
      isOnline: Boolean(activeSession),
      lastSeenAt: activeSession?.lastAuthenticatedAt ?? null,
      userId: account.accountId,
      username: account.username
    });
  }

  function buildIncomingRequestSummary(request) {
    const requesterAccount = playerAccountModel.findById(request.requesterUserId);
    return {
      expiresAt: request.expiresAt,
      requestId: request.requestId,
      requesterUserId: request.requesterUserId,
      status: request.status,
      username: requesterAccount?.username ?? request.requesterUserId
    };
  }

  function buildOutgoingRequestSummary(request) {
    const recipientAccount = playerAccountModel.findById(request.recipientUserId);
    return {
      expiresAt: request.expiresAt,
      recipientUserId: request.recipientUserId,
      requestId: request.requestId,
      status: request.status,
      username: recipientAccount?.username ?? request.recipientUserId
    };
  }

  return {
    getSummary({ sessionAccountId }) {
      maybeFailService();
      friendRequestExpiryWorker.expirePendingRequests();

      friendsMetrics?.recordFriendsListViewed();

      const friends = friendshipRepository
        .listFriendIdsByUser(sessionAccountId)
        .map(buildFriendSummary)
        .filter(Boolean)
        .sort((left, right) => left.username.localeCompare(right.username));
      const incomingRequests = friendRequestRepository
        .listIncomingPending(sessionAccountId)
        .map(buildIncomingRequestSummary);
      const outgoingRequests = friendRequestRepository
        .listOutgoingPending(sessionAccountId)
        .map(buildOutgoingRequestSummary);

      return {
        friends,
        incomingRequests,
        outgoingRequests
      };
    }
  };
}

