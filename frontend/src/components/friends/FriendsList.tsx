/* Purpose: Render the privacy-safe UC-21 friends roster with presence details and removal actions. */
import React from 'react';
import type { FriendSummary } from '../../types/friends';

export interface FriendsListProps {
  errorMessage?: string | null;
  friends: FriendSummary[];
  isLoading?: boolean;
  onRemoveFriend?: (friendUserId: string) => void | Promise<void>;
  removingFriendId?: string | null;
}

function getPresenceCopy(friend: FriendSummary) {
  if (friend.activity) {
    return friend.activity;
  }

  return friend.isOnline ? 'Online now.' : 'Offline right now.';
}

/**
 * Render the current friends list and removal affordances.
 */
export function FriendsList({
  errorMessage = null,
  friends,
  isLoading = false,
  onRemoveFriend,
  removingFriendId = null
}: FriendsListProps) {
  if (isLoading) {
    return (
      <section className="friends-card" data-testid="friends-list-loading">
        <h2>Friends List</h2>
        <p>Loading your friends...</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  if (friends.length === 0) {
    return (
      <section className="friends-card" data-testid="friends-list-empty">
        <h2>Friends List</h2>
        <p>Your friends list is empty right now.</p>
        {errorMessage ? <p role="alert">{errorMessage}</p> : null}
      </section>
    );
  }

  return (
    <section className="friends-card" data-testid="friends-list">
      <h2>Friends List</h2>
      <ul className="friends-list">
        {friends.map((friend) => (
          <li className="friends-list__row" key={friend.userId}>
            <div>
              <p className="friends-list__name">{friend.username}</p>
              <p className="friends-list__meta">
                <span
                  className={`friends-presence friends-presence--${friend.isOnline ? 'online' : 'offline'}`}
                >
                  {friend.isOnline ? 'Online' : 'Offline'}
                </span>
                <span>{getPresenceCopy(friend)}</span>
              </p>
            </div>
            <button
              disabled={removingFriendId === friend.userId}
              onClick={() => {
                if (!window.confirm(`Remove ${friend.username} from your friends list?`)) {
                  return;
                }

                void onRemoveFriend?.(friend.userId);
              }}
              type="button"
            >
              {removingFriendId === friend.userId ? 'Removing...' : `Remove ${friend.username}`}
            </button>
          </li>
        ))}
      </ul>
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}

