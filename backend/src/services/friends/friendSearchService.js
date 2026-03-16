/* Purpose: Search active registered accounts for the UC-21 add-friend flow. */
import { createFriendsUnavailableError } from '../../api/errors/friendsErrors.js';

function isSearchableAccount(account, sessionAccountId) {
  return (
    account.accountId !== sessionAccountId &&
    account.role === 'registered_user' &&
    account.status === 'active'
  );
}

/**
 * Create the friend-search service.
 * @param {{
 *   playerAccountModel: ReturnType<import('../../models/player-account.js').createPlayerAccountModel>,
 *   testControls?: { friendsServiceFailuresRemaining?: number }
 * }} options
 */
export function createFriendSearchService({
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

  return {
    search({ query, sessionAccountId }) {
      maybeFailService();
      const normalizedQuery = String(query ?? '').trim().toLowerCase();

      if (!normalizedQuery) {
        return {
          results: []
        };
      }

      return {
        results: playerAccountModel
          .listAll()
          .filter((account) => isSearchableAccount(account, sessionAccountId))
          .filter((account) => account.username.toLowerCase().includes(normalizedQuery))
          .map((account) => ({
            userId: account.accountId,
            username: account.username
          }))
          .sort((left, right) => left.username.localeCompare(right.username))
      };
    }
  };
}

