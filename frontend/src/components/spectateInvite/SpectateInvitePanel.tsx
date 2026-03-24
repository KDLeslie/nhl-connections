/* Purpose: Render the UC-20 spectator-invite roster, selection controls, and invite delivery feedback. */
import React, { useEffect, useState } from 'react';
import { spectateInviteConfig } from '../../config/inviteConfig';
import type { SpectateInviteStatus, SpectateInviteableFriend } from '../../types/spectate';

export interface SpectateInvitePanelProps {
  errorMessage?: string | null;
  friends: SpectateInviteableFriend[];
  inviteStatuses?: SpectateInviteStatus[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  onInvite?: (friendUserIds: string[]) => void | Promise<void>;
}

function getFriendStateMessage(friend: SpectateInviteableFriend) {
  switch (friend.inviteState) {
    case 'already_spectating':
      return 'Already spectating this match.';
    case 'already_invited':
      return 'Invite already active.';
    case 'retry_available':
      return 'Last delivery failed. Retry is available.';
    default:
      return friend.isOnline ? 'Online now.' : 'Offline, invite will queue.';
  }
}

function getInviteStatusMessage(status?: SpectateInviteStatus) {
  if (!status) {
    return null;
  }

  switch (status.status) {
    case 'accepted':
      return 'Now spectating this match.';
    case 'delivered':
      return 'Invite delivered.';
    case 'failed':
      return 'Delivery failed. Retry available.';
    default:
      return 'Queued until the friend logs back in.';
  }
}

function canSelectFriend(friend: SpectateInviteableFriend) {
  return friend.inviteState === 'available' || friend.inviteState === 'retry_available';
}

/**
 * Render the friend-selection panel for inviting spectators into an active match.
 */
export function SpectateInvitePanel({
  errorMessage = null,
  friends,
  inviteStatuses = [],
  isLoading = false,
  isSubmitting = false,
  onInvite
}: SpectateInvitePanelProps) {
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const inviteStatusesByUserId = new Map(
    inviteStatuses.map((status) => [status.friendUserId, status])
  );

  useEffect(() => {
    if (inviteStatuses.length > 0) {
      setSelectedFriendIds([]);
    }
  }, [inviteStatuses]);

  function toggleFriendSelection(friendUserId: string) {
    setSelectedFriendIds((currentSelection) =>
      currentSelection.includes(friendUserId)
        ? currentSelection.filter((selectedId) => selectedId !== friendUserId)
        : currentSelection.concat(friendUserId)
    );
  }

  if (isLoading) {
    return (
      <section className="private-lobby-card spectate-invite-card">
        <h2>Invite Spectators</h2>
        <p>{spectateInviteConfig.loadingCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (friends.length === 0) {
    return (
      <section className="private-lobby-card spectate-invite-card">
        <h2>Invite Spectators</h2>
        <p>{spectateInviteConfig.emptyStateCopy}</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="private-lobby-card spectate-invite-card">
      <h2>Invite Spectators</h2>
      <p>{spectateInviteConfig.subtitle}</p>
      <p className="spectate-invite-meta">
        Delivery channels: {spectateInviteConfig.deliveryChannels.join(' + ')}
      </p>
      <ul className="spectate-invite-list">
        {friends.map((friend) => {
          const inviteStatusMessage = getInviteStatusMessage(
            inviteStatusesByUserId.get(friend.userId)
          );
          const isSelected = selectedFriendIds.includes(friend.userId);
          const selectable = canSelectFriend(friend);

          return (
            <li className="spectate-invite-row" key={friend.userId}>
              <label className="spectate-invite-select">
                <input
                  aria-label={`Select ${friend.displayName}`}
                  checked={isSelected}
                  disabled={!selectable || isSubmitting}
                  onChange={() => {
                    toggleFriendSelection(friend.userId);
                  }}
                  type="checkbox"
                />
                <span className="spectate-invite-name">{friend.displayName}</span>
              </label>
              <div className="spectate-invite-details">
                <span className={`spectate-presence spectate-presence--${friend.isOnline ? 'online' : 'offline'}`}>
                  {friend.isOnline ? 'Online' : 'Offline'}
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
        {isSubmitting ? 'Sending spectate invites...' : spectateInviteConfig.primaryActionLabel}
      </button>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
