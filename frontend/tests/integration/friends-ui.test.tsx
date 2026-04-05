/* Purpose: Verify the UC-21 friends panel coordinates summary loading, search, request, response, removal, and recovery flows. */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FriendsPanel } from '../../src/components/friends/FriendsPanel';
import type { FriendsSummarySuccessResult } from '../../src/services/friendsClient';
import type { LobbyInviteAcceptPayload, LobbyInviteErrorResult } from '../../src/types/lobby';

type LobbyInviteAcceptResult =
  | LobbyInviteErrorResult
  | {
      invite: LobbyInviteAcceptPayload;
      kind: 'success';
    };

function createSummary(
  overrides: Partial<Omit<FriendsSummarySuccessResult, 'kind'>> = {}
): FriendsSummarySuccessResult {
  return {
    friends: [],
    incomingRequests: [],
    kind: 'success' as const,
    outgoingRequests: [],
    ...overrides
  };
}

describe('FriendsPanel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders the placeholder without a registered session', () => {
    render(<FriendsPanel />);

    expect(screen.getByTestId('friends-panel-placeholder')).toBeInTheDocument();
  });

  it('shows the summary-unavailable fallback when the initial load throws', async () => {
    render(
      <FriendsPanel
        loadSummary={() => Promise.reject(new Error('summary boom'))}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(/friends list unavailable/i);
    expect(screen.getByTestId('friends-list-empty')).toBeInTheDocument();
  });

  it('shows the lobby-invite fallback when the initial invite load throws', async () => {
    render(
      <FriendsPanel
        loadLobbyInvites={() => Promise.reject(new Error('invite boom'))}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /private lobby invites are temporarily unavailable/i
    );
    expect(screen.getByTestId('private-lobby-invites-empty')).toBeInTheDocument();
  });

  it('shows the lobby-invite error state when invite loading returns an error result', async () => {
    render(
      <FriendsPanel
        loadLobbyInvites={() =>
          Promise.resolve({
            errorCode: 'INVITES_UNAVAILABLE',
            kind: 'error' as const,
            message: 'Private lobby invites are unavailable right now.'
          })
        }
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /private lobby invites are unavailable right now/i
    );
    expect(screen.getByTestId('private-lobby-invites-empty')).toBeInTheDocument();
  });

  it('loads friends and handles send, accept, decline, and remove flows', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: '2026-03-15T20:00:00.000Z',
              userId: 'friend-alpha',
              username: 'friend_alpha'
            }
          ],
          incomingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-accept',
              requesterUserId: 'requester-1',
              status: 'pending',
              username: 'incoming_one'
            },
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-decline',
              requesterUserId: 'requester-2',
              status: 'pending',
              username: 'incoming_two'
            }
          ],
          outgoingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-1',
              requestId: 'outgoing-1',
              status: 'pending',
              username: 'outgoing_one'
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: '2026-03-15T20:00:00.000Z',
              userId: 'friend-alpha',
              username: 'friend_alpha'
            }
          ],
          incomingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-accept',
              requesterUserId: 'requester-1',
              status: 'pending',
              username: 'incoming_one'
            },
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-decline',
              requesterUserId: 'requester-2',
              status: 'pending',
              username: 'incoming_two'
            }
          ],
          outgoingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-1',
              requestId: 'outgoing-1',
              status: 'pending',
              username: 'outgoing_one'
            },
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-2',
              requestId: 'outgoing-2',
              status: 'pending',
              username: 'search_candidate'
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: '2026-03-15T20:00:00.000Z',
              userId: 'friend-alpha',
              username: 'friend_alpha'
            },
            {
              activity: null,
              isOnline: false,
              lastSeenAt: null,
              userId: 'friend-beta',
              username: 'friend_beta'
            }
          ],
          incomingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-decline',
              requesterUserId: 'requester-2',
              status: 'pending',
              username: 'incoming_two'
            }
          ],
          outgoingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-1',
              requestId: 'outgoing-1',
              status: 'pending',
              username: 'outgoing_one'
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: '2026-03-15T20:00:00.000Z',
              userId: 'friend-alpha',
              username: 'friend_alpha'
            },
            {
              activity: null,
              isOnline: false,
              lastSeenAt: null,
              userId: 'friend-beta',
              username: 'friend_beta'
            }
          ],
          incomingRequests: [],
          outgoingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-1',
              requestId: 'outgoing-1',
              status: 'pending',
              username: 'outgoing_one'
            }
          ]
        })
      )
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: false,
              lastSeenAt: null,
              userId: 'friend-beta',
              username: 'friend_beta'
            }
          ],
          incomingRequests: [],
          outgoingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              recipientUserId: 'recipient-1',
              requestId: 'outgoing-1',
              status: 'pending',
              username: 'outgoing_one'
            }
          ]
        })
      );
    const searchUsers = vi.fn().mockResolvedValue({
      kind: 'success',
      results: [
        {
          userId: 'candidate-1',
          username: 'search_candidate'
        }
      ]
    });
    const sendRequest = vi.fn().mockResolvedValue({
      kind: 'success',
      request: {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'candidate-1',
        requestId: 'request-send',
        requesterUserId: 'session-user',
        status: 'pending'
      }
    });
    const acceptRequest = vi.fn().mockResolvedValue({
      friendship: {
        createdAt: '2026-03-15T20:05:00.000Z',
        friendshipId: 'friendship-1',
        userIdA: 'friend-beta',
        userIdB: 'session-user'
      },
      kind: 'success'
    });
    const declineRequest = vi.fn().mockResolvedValue({
      kind: 'success',
      request: {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'session-user',
        requestId: 'request-decline',
        requesterUserId: 'requester-2',
        status: 'declined',
        updatedAt: '2026-03-15T20:06:00.000Z'
      }
    });
    const removeFriend = vi.fn().mockResolvedValue({
      kind: 'success',
      removed: true
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <FriendsPanel
        acceptRequest={acceptRequest}
        createIdempotencyKey={(prefix) => `id-${prefix}`}
        declineRequest={declineRequest}
        loadSummary={loadSummary}
        removeFriend={removeFriend}
        searchUsers={searchUsers}
        sendRequest={sendRequest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), 'candidate');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(searchUsers).toHaveBeenCalledWith({
      query: 'candidate',
      sessionId: 'session-1'
    });

    await user.click(await screen.findByRole('button', { name: /add search_candidate/i }));
    await waitFor(() => {
      expect(sendRequest).toHaveBeenCalledWith({
        idempotencyKey: 'id-friend-request',
        sessionId: 'session-1',
        username: 'search_candidate'
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/sent a friend request/i);

    await user.click(screen.getAllByRole('button', { name: /^accept$/i })[0]);
    await waitFor(() => {
      expect(acceptRequest).toHaveBeenCalledWith({
        idempotencyKey: 'id-friend-request-accept',
        requestId: 'request-accept',
        sessionId: 'session-1'
      });
    });
    expect(await screen.findByText('friend_beta')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /^decline$/i })[0]);
    await waitFor(() => {
      expect(declineRequest).toHaveBeenCalledWith({
        idempotencyKey: 'id-friend-request-decline',
        requestId: 'request-decline',
        sessionId: 'session-1'
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('incoming_two')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /remove friend_alpha/i }));
    await waitFor(() => {
      expect(removeFriend).toHaveBeenCalledWith({
        friendUserId: 'friend-alpha',
        sessionId: 'session-1'
      });
    });
    await waitFor(() => {
      expect(screen.queryByText('friend_alpha')).not.toBeInTheDocument();
    });
  });

  it('surfaces load, search, and action errors from result unions and thrown failures', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'FRIENDS_SERVICE_UNAVAILABLE',
        kind: 'error',
        message: 'Friends list unavailable.',
        retryable: true
      })
      .mockResolvedValueOnce(
        createSummary({
          incomingRequests: [
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-accept',
              requesterUserId: 'requester-1',
              status: 'pending',
              username: 'incoming_one'
            },
            {
              expiresAt: '2026-03-22T20:00:00.000Z',
              requestId: 'request-decline',
              requesterUserId: 'requester-2',
              status: 'pending',
              username: 'incoming_two'
            }
          ]
        })
      )
      .mockRejectedValueOnce(new Error('summary boom'));
    const searchUsers = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'USER_NOT_FOUND',
        kind: 'error',
        message: 'User not found.'
      })
      .mockRejectedValueOnce(new Error('search boom'))
      .mockResolvedValueOnce({
        kind: 'success',
        results: [
          {
            userId: 'candidate-1',
            username: 'search_candidate'
          }
        ]
      });
    const sendRequest = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'DUPLICATE_REQUEST',
        kind: 'error',
        message: 'A pending friend request already exists for this player pair.'
      })
      .mockRejectedValueOnce(new Error('send boom'));
    const acceptRequest = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'REQUEST_EXPIRED',
        kind: 'error',
        message: 'That friend request has expired.'
      })
      .mockRejectedValueOnce(new Error('accept boom'));
    const declineRequest = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'INVALID_REQUEST',
        kind: 'error',
        message: 'Only pending friend requests can be declined.'
      })
      .mockRejectedValueOnce(new Error('decline boom'));
    const removeFriend = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'NOT_FRIENDS',
        kind: 'error',
        message: 'That player is not in your friends list.'
      })
      .mockRejectedValueOnce(new Error('remove boom'));
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const { rerender } = render(
      <FriendsPanel
        acceptRequest={acceptRequest}
        declineRequest={declineRequest}
        loadSummary={loadSummary}
        removeFriend={removeFriend}
        searchUsers={searchUsers}
        sendRequest={sendRequest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(/friends list unavailable/i);

    rerender(
      <FriendsPanel
        acceptRequest={acceptRequest}
        declineRequest={declineRequest}
        loadSummary={loadSummary}
        removeFriend={removeFriend}
        searchUsers={searchUsers}
        sendRequest={sendRequest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-2'
        }}
      />
    );

    expect(await screen.findByText('incoming_one')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), 'missing');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/user not found/i);

    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'boom');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/search is temporarily unavailable/i);

    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'candidate');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await user.click(await screen.findByRole('button', { name: /add search_candidate/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/pending friend request already exists/i);

    await user.click(await screen.findByRole('button', { name: /add search_candidate/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/delivery failed/i);

    await user.click(screen.getAllByRole('button', { name: /^accept$/i })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/expired/i);

    await user.click(screen.getAllByRole('button', { name: /^accept$/i })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/acceptance failed/i);

    await user.click(screen.getAllByRole('button', { name: /^decline$/i })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/only pending friend requests can be declined/i);

    await user.click(screen.getAllByRole('button', { name: /^decline$/i })[0]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/decline failed/i);

    rerender(
      <FriendsPanel
        acceptRequest={acceptRequest}
        declineRequest={declineRequest}
        loadSummary={() =>
          Promise.resolve(
            createSummary({
              friends: [
                {
                  activity: null,
                  isOnline: true,
                  lastSeenAt: null,
                  userId: 'friend-alpha',
                  username: 'friend_alpha'
                }
              ]
            })
          )
        }
        removeFriend={removeFriend}
        searchUsers={searchUsers}
        sendRequest={sendRequest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-3'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remove friend_alpha/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/not in your friends list/i);

    await user.click(screen.getByRole('button', { name: /remove friend_alpha/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/removal failed/i);
  });

  it('ignores a late summary response after the session resets', async () => {
    let resolveDeferred: ((value: FriendsSummarySuccessResult) => void) | undefined;
    const deferred = new Promise<FriendsSummarySuccessResult>((resolve) => {
      resolveDeferred = resolve;
    });
    const loadSummary = vi.fn(() => deferred);
    const { rerender } = render(
      <FriendsPanel
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    rerender(<FriendsPanel loadSummary={loadSummary} sessionContext={null} />);
    if (resolveDeferred) {
      resolveDeferred(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: null,
              userId: 'late-friend',
              username: 'late_friend'
            }
          ]
        })
      );
    }

    await waitFor(() => {
      expect(screen.getByTestId('friends-panel-placeholder')).toBeInTheDocument();
    });
    expect(screen.queryByText('late_friend')).not.toBeInTheDocument();
  });

  it('ignores a late summary failure after the session resets', async () => {
    let rejectDeferred: ((reason?: unknown) => void) | undefined;
    const deferred = new Promise<FriendsSummarySuccessResult>((_, reject) => {
      rejectDeferred = reject;
    });
    const loadSummary = vi.fn(() => deferred);
    const { rerender } = render(
      <FriendsPanel
        loadSummary={loadSummary}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    rerender(<FriendsPanel loadSummary={loadSummary} sessionContext={null} />);
    if (rejectDeferred) {
      rejectDeferred(new Error('summary boom'));
    }

    await waitFor(() => {
      expect(screen.getByTestId('friends-panel-placeholder')).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('ignores a late lobby-invite failure after the session resets', async () => {
    let rejectDeferred: ((reason?: unknown) => void) | undefined;
    const deferred = new Promise<{ invites: []; kind: 'success' }>((_, reject) => {
      rejectDeferred = reject;
    });
    const loadLobbyInvites = vi.fn(() => deferred);
    const { rerender } = render(
      <FriendsPanel
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    rerender(<FriendsPanel loadLobbyInvites={loadLobbyInvites} loadSummary={() => Promise.resolve(createSummary())} sessionContext={null} />);
    if (rejectDeferred) {
      rejectDeferred(new Error('invite boom'));
    }

    await waitFor(() => {
      expect(screen.getByTestId('friends-panel-placeholder')).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('surfaces refresh-summary errors after a successful request action', async () => {
    const user = userEvent.setup();
    const loadSummary = vi
      .fn()
      .mockResolvedValueOnce(
        createSummary({
          friends: [
            {
              activity: null,
              isOnline: true,
              lastSeenAt: '2026-03-15T20:00:00.000Z',
              userId: 'friend-alpha',
              username: 'friend_alpha'
            }
          ]
        })
      )
      .mockResolvedValueOnce({
        errorCode: 'FRIENDS_SERVICE_UNAVAILABLE',
        kind: 'error',
        message: 'Friends list unavailable.',
        retryable: true
      });
    const searchUsers = vi.fn().mockResolvedValue({
      kind: 'success',
      results: [
        {
          userId: 'candidate-1',
          username: 'search_candidate'
        }
      ]
    });
    const sendRequest = vi.fn().mockResolvedValue({
      kind: 'success',
      request: {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'candidate-1',
        requestId: 'request-send',
        requesterUserId: 'session-user',
        status: 'pending'
      }
    });

    render(
      <FriendsPanel
        createIdempotencyKey={(prefix) => `id-${prefix}`}
        loadSummary={loadSummary}
        searchUsers={searchUsers}
        sendRequest={sendRequest}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox'), 'candidate');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await user.click(await screen.findByRole('button', { name: /add search_candidate/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/sent a friend request/i);
    expect(await screen.findByRole('alert')).toHaveTextContent(/friends list unavailable/i);
    expect(screen.getByTestId('friends-list-empty')).toBeInTheDocument();
  });

  it('reactively shows new private lobby invites and accepts them without a page refresh', async () => {
    const user = userEvent.setup();
    const loadSummary = vi.fn().mockResolvedValue(createSummary());
    const loadLobbyInvites = vi
      .fn()
      .mockResolvedValueOnce({
        invites: [],
        kind: 'success'
      })
      .mockResolvedValue({
        invites: [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: 'Join up',
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered' as const
          }
        ],
        kind: 'success'
      });
    const acceptLobbyInvite = vi.fn().mockResolvedValue({
      invite: {
        inviteCode: 'INVITE123',
        inviteId: 'invite-1',
        inviteLink: 'https://example.test/lobbies/join/INVITE123',
        joinStatus: 'joined',
        lobbyId: 'LOBBY123',
        reservationExpiresAt: '2026-03-15T18:02:00.000Z'
      },
      kind: 'success'
    });
    const onLobbyInviteOpened = vi.fn();

    render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={loadSummary}
        lobbyInviteRefreshIntervalMilliseconds={25}
        onLobbyInviteOpened={onLobbyInviteOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByTestId('private-lobby-invites-empty')).toBeInTheDocument();

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /accept & join/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));

    await waitFor(() => {
      expect(acceptLobbyInvite).toHaveBeenCalledWith({
        inviteId: 'invite-1',
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      });
    });
    expect(onLobbyInviteOpened).toHaveBeenCalledWith('INVITE123');
  });

  it('opens spectator mode instead of a player join when a live lobby invite is marked as spectator-only', async () => {
    const user = userEvent.setup();
    const loadSummary = vi.fn().mockResolvedValue(createSummary());
    const loadLobbyInvites = vi.fn().mockResolvedValue({
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          inviterDisplayName: 'friend_alpha',
          lobbyId: 'LOBBY123',
          message: 'Watch the finish',
          opensAsSpectator: true,
          reservationExpiresAt: null,
          sentAt: '2026-03-15T18:00:00.000Z',
          status: 'delivered' as const
        }
      ],
      kind: 'success'
    });
    const acceptLobbyInvite = vi.fn().mockResolvedValue({
      invite: {
        inviteCode: 'INVITE123',
        inviteId: 'invite-1',
        inviteLink: 'https://example.test/lobbies/join/INVITE123',
        joinStatus: 'spectating' as const,
        lobbyId: 'LOBBY123',
        matchId: 'LOBBY123',
        reservationExpiresAt: null,
        spectatorState: {
          activeTurnParticipantId: 'participant-host',
          chainPlayerIds: ['8478402'],
          currentPlayerId: '8478402',
          matchId: 'LOBBY123',
          participants: [
            {
              participantId: 'participant-host',
              role: 'registered_user' as const
            },
            {
              participantId: 'participant-friend',
              role: 'registered_user' as const
            }
          ],
          status: 'active',
          turnId: 'turn-3',
          turnSequence: 3
        }
      },
      kind: 'success'
    });
    const onLobbyInviteOpened = vi.fn();

    render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={loadSummary}
        onLobbyInviteOpened={onLobbyInviteOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByRole('button', { name: /watch live/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /watch live/i }));

    expect(await screen.findByTestId('active-spectator-view')).toHaveTextContent(
      "Watching friend_alpha's live private match."
    );
    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent(/Match ID\s*LOBBY123/i);
    expect(screen.getByTestId('active-spectator-view')).toHaveTextContent(/Turn token\s*turn-3/i);
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Gameplay inputs are disabled while spectating.'
    );
    expect(onLobbyInviteOpened).not.toHaveBeenCalled();
  });

  it('surfaces lobby-invite acceptance errors and thrown failures', async () => {
    const user = userEvent.setup();
    const loadSummary = vi.fn().mockResolvedValue(createSummary());
    const loadLobbyInvites = vi
      .fn()
      .mockResolvedValueOnce({
        invites: [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered' as const
          }
        ],
        kind: 'success'
      })
      .mockResolvedValue({
        invites: [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered' as const
          }
        ],
        kind: 'success'
      });
    const acceptLobbyInvite = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'INVITE_EXPIRED',
        kind: 'error',
        message: 'Invite expired.'
      })
      .mockRejectedValueOnce(new Error('accept boom'));
    const onLobbyInviteOpened = vi.fn();

    render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={loadSummary}
        onLobbyInviteOpened={onLobbyInviteOpened}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invite expired/i);
    expect(loadLobbyInvites).toHaveBeenCalledTimes(2);
    expect(onLobbyInviteOpened).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /private lobby acceptance failed\. please retry\./i
    );
    expect(onLobbyInviteOpened).not.toHaveBeenCalled();
  });

  it('uses the default lobby-invite accept fallback when no accept handler is provided', async () => {
    const user = userEvent.setup();
    const loadLobbyInvites = vi.fn().mockResolvedValue({
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          inviterDisplayName: 'friend_alpha',
          lobbyId: 'LOBBY123',
          message: null,
          reservationExpiresAt: null,
          sentAt: '2026-03-15T18:00:00.000Z',
          status: 'delivered' as const
        }
      ],
      kind: 'success' as const
    });

    render(
      <FriendsPanel
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /private lobby invites are unavailable right now/i
    );
    expect(loadLobbyInvites).toHaveBeenCalledTimes(2);
  });

  it('surfaces invite-refresh errors after an invite acceptance error', async () => {
    const user = userEvent.setup();
    const loadLobbyInvites = vi
      .fn()
      .mockResolvedValueOnce({
        invites: [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered' as const
          }
        ],
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        errorCode: 'INVITES_UNAVAILABLE',
        kind: 'error' as const,
        message: 'Private lobby inbox refresh failed.'
      });
    const acceptLobbyInvite = vi.fn().mockResolvedValue({
      errorCode: 'INVITE_EXPIRED',
      kind: 'error' as const,
      message: 'Invite expired.'
    });

    render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));

    expect(await screen.findByText(/invite expired\./i)).toBeInTheDocument();
    expect(await screen.findByText(/private lobby inbox refresh failed\./i)).toBeInTheDocument();
  });

  it('ignores stale invite refresh results after the session changes during an accept flow', async () => {
    const user = userEvent.setup();
    let resolveAcceptLobbyInvite: ((value: LobbyInviteAcceptResult) => void) | undefined;
    const acceptLobbyInvite = vi.fn().mockImplementation(
      () =>
        new Promise<LobbyInviteAcceptResult>((resolve) => {
          resolveAcceptLobbyInvite = resolve;
        })
    );
    const loadLobbyInvites = vi
      .fn()
      .mockResolvedValueOnce({
        invites: [
          {
            expiresAt: '2026-03-16T18:00:00.000Z',
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            inviterDisplayName: 'friend_alpha',
            lobbyId: 'LOBBY123',
            message: null,
            reservationExpiresAt: null,
            sentAt: '2026-03-15T18:00:00.000Z',
            status: 'delivered' as const
          }
        ],
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        invites: [],
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        errorCode: 'INVITES_UNAVAILABLE',
        kind: 'error' as const,
        message: 'Stale invite refresh should be ignored.'
      });
    const { rerender } = render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /accept & join/i }));

    rerender(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={() => Promise.resolve(createSummary())}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-2'
        }}
      />
    );

    expect(await screen.findByTestId('private-lobby-invites-empty')).toBeInTheDocument();

    if (resolveAcceptLobbyInvite) {
      resolveAcceptLobbyInvite({
        errorCode: 'INVITE_EXPIRED',
        kind: 'error',
        message: 'Invite expired.'
      });
    }

    expect(await screen.findByRole('alert')).toHaveTextContent(/invite expired/i);
    expect(screen.queryByText(/stale invite refresh should be ignored\./i)).not.toBeInTheDocument();
  });

  it('replaces changed invite payloads and clears non-empty invite state on refresh errors', async () => {
    const user = userEvent.setup();
    const loadSummary = vi.fn().mockResolvedValue(createSummary());
    const baseInvite = {
      expiresAt: '2026-03-16T18:00:00.000Z',
      inviteCode: 'INVITE123',
      inviteId: 'invite-1',
      inviteLink: 'https://example.test/lobbies/join/INVITE123',
      inviterDisplayName: 'friend_alpha',
      lobbyId: 'LOBBY123',
      message: null,
      sentAt: '2026-03-15T18:00:00.000Z'
    } as const;
    const loadLobbyInvites = vi
      .fn()
      .mockResolvedValueOnce({
        invites: [
          {
            ...baseInvite,
            reservationExpiresAt: null,
            status: 'delivered' as const
          }
        ],
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        invites: [
          {
            ...baseInvite,
            reservationExpiresAt: '2099-01-01T00:00:00.000Z',
            status: 'accepted' as const
          }
        ],
        kind: 'success' as const
      })
      .mockResolvedValueOnce({
        errorCode: 'INVITES_UNAVAILABLE',
        kind: 'error' as const,
        message: 'Invite refresh unavailable.'
      })
      .mockResolvedValueOnce({
        errorCode: 'INVITES_UNAVAILABLE',
        kind: 'error' as const,
        message: 'Invite refresh unavailable.'
      });
    const acceptLobbyInvite = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'INVITE_EXPIRED',
        kind: 'error' as const,
        message: 'Invite expired.'
      })
      .mockResolvedValueOnce({
        errorCode: 'INVITE_EXPIRED',
        kind: 'error' as const,
        message: 'Invite expired.'
      });

    render(
      <FriendsPanel
        acceptLobbyInvite={acceptLobbyInvite}
        loadLobbyInvites={loadLobbyInvites}
        loadSummary={loadSummary}
        lobbyInviteRefreshIntervalMilliseconds={60_000}
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
      />
    );

    expect(await screen.findByText('friend_alpha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /accept & join/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /accept & join/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry join/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/invite expired\./i);

    await user.click(screen.getByRole('button', { name: /retry join/i }));
    await waitFor(() => {
      expect(screen.getByTestId('private-lobby-invites-empty')).toBeInTheDocument();
    });
    expect(
      within(screen.getByTestId('private-lobby-invites-empty')).getByRole('alert')
    ).toHaveTextContent(/invite refresh unavailable\./i);
    expect(loadLobbyInvites).toHaveBeenCalledTimes(3);
    expect(acceptLobbyInvite).toHaveBeenCalledTimes(2);
  });
});
