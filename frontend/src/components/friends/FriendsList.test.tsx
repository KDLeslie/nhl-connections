/* Purpose: Verify the UC-21 friends list handles loading, empty, remove-confirmation, and error states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FriendsList } from './FriendsList';

describe('FriendsList', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading, empty, and inline error states', () => {
    const { rerender } = render(
      <FriendsList errorMessage="Loading the friends list failed." friends={[]} isLoading />
    );

    expect(screen.getByTestId('friends-list-loading')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/loading the friends list failed/i);

    rerender(<FriendsList errorMessage="Friends list unavailable." friends={[]} />);
    expect(screen.getByTestId('friends-list-empty')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/friends list unavailable/i);

    rerender(
      <FriendsList
        errorMessage="Roster sync is delayed."
        friends={[
          {
            activity: null,
            isOnline: true,
            lastSeenAt: '2026-03-15T20:00:00.000Z',
            userId: 'friend-1',
            username: 'friend_one'
          }
        ]}
      />
    );

    expect(screen.getByTestId('friends-list')).toBeInTheDocument();
    expect(screen.getByText(/online now/i)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/roster sync is delayed/i);
  });

  it('renders friends and only removes after confirmation', async () => {
    const user = userEvent.setup();
    const onRemoveFriend = vi.fn();
    const confirmMock = vi.spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);

    render(
      <FriendsList
        friends={[
          {
            activity: 'In a match',
            isOnline: true,
            lastSeenAt: '2026-03-15T20:00:00.000Z',
            userId: 'friend-1',
            username: 'friend_one'
          },
          {
            activity: null,
            isOnline: false,
            lastSeenAt: null,
            userId: 'friend-2',
            username: 'friend_two'
          }
        ]}
        onRemoveFriend={onRemoveFriend}
        removingFriendId="friend-2"
      />
    );

    expect(screen.getByText(/in a match/i)).toBeInTheDocument();
    expect(screen.getByText(/offline right now/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /removing/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /remove friend_one/i }));
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(onRemoveFriend).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /remove friend_one/i }));
    expect(onRemoveFriend).toHaveBeenCalledWith('friend-1');
  });
});
