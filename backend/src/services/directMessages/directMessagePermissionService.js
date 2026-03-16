/* Purpose: Enforce registered-user and confirmed-friend eligibility for UC-24 direct-message access. */
import { createDirectMessageError } from '../../api/directMessages/directMessageErrorPresenter.js';

function isRegisteredActiveAccount(account) {
  return account?.role === 'registered_user' && account?.status === 'active';
}

/**
 * Create the direct-message permission service.
 * @param {{
 *   friendshipRepository: ReturnType<import('../friends/friendshipRepository.js').createFriendshipRepository>,
 *   playerAccountModel: ReturnType<import('../../models/player-account.js').createPlayerAccountModel>
 * }} options
 */
export function createDirectMessagePermissionService({
  friendshipRepository,
  playerAccountModel
}) {
  return {
    ensureConfirmedFriendAccess({ friendId, requesterId }) {
      const requesterAccount = playerAccountModel.findById(requesterId);
      const friendAccount = playerAccountModel.findById(friendId);

      if (!isRegisteredActiveAccount(requesterAccount) || !isRegisteredActiveAccount(friendAccount)) {
        throw createDirectMessageError('DIRECT_MESSAGE_FORBIDDEN');
      }

      const friendship = friendshipRepository.findByUsers(requesterId, friendId);
      if (!friendship) {
        throw createDirectMessageError('DIRECT_MESSAGE_FORBIDDEN');
      }

      return {
        friendAccount,
        friendship,
        requesterAccount
      };
    }
  };
}

