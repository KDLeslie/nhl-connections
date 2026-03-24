/* Purpose: Render player-invite and spectator-invite friend rosters with mode-specific copy and delivery feedback. */
import React, { useEffect, useState } from 'react';
import { lobbyInviteConfig } from '../../config/inviteConfig';
import type { InviteableLobbyFriend, LobbyInviteStatus } from '../../types/lobby';

type InviteFriendsMode = 'player' | 'spectator';

export interface InviteFriendsProps {
  errorMessage?: string | null;
  friends: InviteableLobbyFriend[];
  inviteStatuses?: LobbyInviteStatus[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  mode?: InviteFriendsMode;
  onInvite?: (friendIds: string[]) => void | Promise<void>;
}

function getPanelCopy(mode: InviteFriendsMode) {
  if (mode === 'spectator') {
    return {
      emptyStateCopy: 'No friends are currently available to invite as spectators.',
      loadingCopy: 'Loading spectator friend presence...',
      primaryActionLabel: 'Send spectator invites',
      subtitle:
        'Invite friends to watch the live match in read-only spectator mode. Spectators do not take player slots.',
      title: 'Invite Spectators'
    };
  }

  return {
    emptyStateCopy: lobbyInviteConfig.emptyStateCopy,
    loadingCopy: lobbyInviteConfig.loadingCopy,
    primaryActionLabel: lobbyInviteConfig.primaryActionLabel,
    subtitle:
      'Invite friends to join this private lobby as players. Once the live match can no longer take another player, later accepts switch to spectator mode instead of bypassing the cap.',
    title: 'Invite Players'
  };
}

function getFriendStateMessage(friend: InviteableLobbyFriend, mode: InviteFriendsMode) {
  switch (friend.inviteState) {
    case 'already_in_lobby':
      return mode === 'spectator' ? 'Already playing in this match.' : 'Already in this lobby.';
    case 'already_invited':
      return mode === 'spectator'
        ? 'Invite already sent. Opening it will watch the live match.'
        : 'Invite already sent.';
    case 'retry_available':
      return 'Last delivery failed. Retry is available.';
    default:
      if (friend.onlineStatus === 'online') {
        return mode === 'spectator' ? 'Online now. They can start watching right away.' : 'Online now.';
      }

      return mode === 'spectator'
        ? 'Offline, spectator invite will queue.'
        : 'Offline, invite will queue.';
  }
}

function getInviteStatusMessage(status: LobbyInviteStatus | undefined, mode: InviteFriendsMode) {
  if (!status) {
    return null;
  }

  switch (status.status) {
    case 'delivered':
      return mode === 'spectator' ? 'Spectator invite delivered.' : 'Invite delivered.';
    case 'failed':
      return 'Delivery failed. Retry available.';
    default:
      return mode === 'spectator'
        ? 'Queued until the friend logs back in to spectate.'
        : 'Queued until the friend logs back in.';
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
  mode = 'player',
  onInvite
}: InviteFriendsProps) {
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const panelCopy = getPanelCopy(mode);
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
        <h2>{panelCopy.title}</h2>
        <p>{panelCopy.loadingCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (friends.length === 0) {
    return (
      <section className="private-lobby-card invite-friends-card">
        <h2>{panelCopy.title}</h2>
        <p>{panelCopy.emptyStateCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="private-lobby-card invite-friends-card">
      <h2>{panelCopy.title}</h2>
      <p>{panelCopy.subtitle}</p>
      <p className="invite-friends-meta">
        Delivery channels: {lobbyInviteConfig.deliveryChannels.join(' + ')}
      </p>
      <ul className="invite-friends-list">
        {friends.map((friend) => {
          const inviteStatusMessage = getInviteStatusMessage(
            inviteStatusesByFriendId.get(friend.playerId),
            mode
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
                <span>{inviteStatusMessage ?? getFriendStateMessage(friend, mode)}</span>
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
        {isSubmitting ? 'Sending invites...' : panelCopy.primaryActionLabel}
      </button>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
