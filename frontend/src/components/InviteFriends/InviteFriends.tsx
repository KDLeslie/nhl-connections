/* Purpose: Render the inviteable friend roster, selection controls, and delivery feedback for UC-19. */
import React, { useEffect, useState } from 'react';
import { lobbyInviteConfig } from '../../config/inviteConfig';
import type { InviteableLobbyFriend, LobbyInviteStatus } from '../../types/lobby';

export interface InviteFriendsProps {
  errorMessage?: string | null;
  friends: InviteableLobbyFriend[];
  inviteStatuses?: LobbyInviteStatus[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  onInvite?: (friendIds: string[]) => void | Promise<void>;
}

function getFriendStateMessage(friend: InviteableLobbyFriend) {
  switch (friend.inviteState) {
    case 'already_in_lobby':
      return 'Already in this lobby.';
    case 'already_invited':
      return 'Invite already sent.';
    case 'retry_available':
      return 'Last delivery failed. Retry is available.';
    default:
      return friend.onlineStatus === 'online' ? 'Online now.' : 'Offline, invite will queue.';
  }
}

function getInviteStatusMessage(status?: LobbyInviteStatus) {
  if (!status) {
    return null;
  }

  switch (status.status) {
    case 'delivered':
      return 'Invite delivered.';
    case 'failed':
      return 'Delivery failed. Retry available.';
    default:
      return 'Queued until the friend logs back in.';
  }
}

function canSelectFriend(friend: InviteableLobbyFriend) {
  return friend.inviteState === 'available' || friend.inviteState === 'retry_available';
}

/**
 * Render the invite-friends selection panel for a connected private lobby.
 */
export function InviteFriends({
  errorMessage = null,
  friends,
  inviteStatuses = [],
  isLoading = false,
  isSubmitting = false,
  onInvite
}: InviteFriendsProps) {
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const inviteStatusesByFriendId = new Map(
    inviteStatuses.map((status) => [status.friendId, status])
  );

  useEffect(() => {
    if (inviteStatuses.length > 0) {
      setSelectedFriendIds([]);
    }
  }, [inviteStatuses]);

  function toggleFriendSelection(friendId: string) {
    setSelectedFriendIds((currentSelection) =>
      currentSelection.includes(friendId)
        ? currentSelection.filter((selectedId) => selectedId !== friendId)
        : currentSelection.concat(friendId)
    );
  }

  if (isLoading) {
    return (
      <section className="private-lobby-card invite-friends-card">
        <h2>Invite Friends</h2>
        <p>{lobbyInviteConfig.loadingCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (friends.length === 0) {
    return (
      <section className="private-lobby-card invite-friends-card">
        <h2>Invite Friends</h2>
        <p>{lobbyInviteConfig.emptyStateCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="private-lobby-card invite-friends-card">
      <h2>Invite Friends</h2>
      <p>{lobbyInviteConfig.subtitle}</p>
      <p className="invite-friends-meta">
        Delivery channels: {lobbyInviteConfig.deliveryChannels.join(' + ')}
      </p>
      <ul className="invite-friends-list">
        {friends.map((friend) => {
          const inviteStatusMessage = getInviteStatusMessage(
            inviteStatusesByFriendId.get(friend.playerId)
          );
          const isSelected = selectedFriendIds.includes(friend.playerId);
          const selectable = canSelectFriend(friend);

          return (
            <li className="invite-friends-row" key={friend.playerId}>
              <label className="invite-friends-select">
                <input
                  aria-label={`Select ${friend.displayName}`}
                  checked={isSelected}
                  disabled={!selectable || isSubmitting}
                  onChange={() => {
                    toggleFriendSelection(friend.playerId);
                  }}
                  type="checkbox"
                />
                <span className="invite-friends-name">{friend.displayName}</span>
              </label>
              <div className="invite-friends-details">
                <span className={`invite-presence invite-presence--${friend.onlineStatus}`}>
                  {friend.onlineStatus === 'online' ? 'Online' : 'Offline'}
                </span>
                <span>{inviteStatusMessage ?? getFriendStateMessage(friend)}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <button
        disabled={selectedFriendIds.length === 0 || isSubmitting}
        onClick={() => {
          void onInvite?.(selectedFriendIds);
        }}
        type="button"
      >
        {isSubmitting ? 'Sending invites...' : lobbyInviteConfig.primaryActionLabel}
      </button>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
