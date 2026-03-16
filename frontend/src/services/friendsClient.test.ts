/* Purpose: Verify the UC-21 friends client maps summary, search, request, and removal responses into UI-friendly unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptFriendRequest,
  declineFriendRequest,
  getFriendsSummary,
  removeFriend,
  searchFriendUsers,
  sendFriendRequest
} from './friendsClient';

describe('friendsClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps successful summary, search, create, accept, decline, and remove responses', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            friends: [
              {
                activity: null,
                isOnline: true,
                lastSeenAt: '2026-03-15T20:00:00.000Z',
                userId: 'friend-1',
                username: 'friend_one'
              }
            ],
            incomingRequests: [],
            outgoingRequests: []
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            results: [
              {
                userId: 'candidate-1',
                username: 'candidate_one'
              }
            ]
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            expiresAt: '2026-03-22T20:00:00.000Z',
            recipientUserId: 'candidate-1',
            requestId: 'request-1',
            requesterUserId: 'session-user',
            status: 'pending'
          }),
          {
            status: 201
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            createdAt: '2026-03-15T20:05:00.000Z',
            friendshipId: 'friendship-1',
            userIdA: 'candidate-1',
            userIdB: 'session-user'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            expiresAt: '2026-03-22T20:00:00.000Z',
            recipientUserId: 'candidate-1',
            requestId: 'request-2',
            requesterUserId: 'session-user',
            status: 'declined',
            updatedAt: '2026-03-15T20:06:00.000Z'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            removed: true
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      getFriendsSummary({
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: '2026-03-15T20:00:00.000Z',
          userId: 'friend-1',
          username: 'friend_one'
        }
      ],
      incomingRequests: [],
      kind: 'success',
      outgoingRequests: []
    });

    await expect(
      searchFriendUsers({
        query: 'candidate',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success',
      results: [
        {
          userId: 'candidate-1',
          username: 'candidate_one'
        }
      ]
    });

    await expect(
      sendFriendRequest({
        idempotencyKey: 'request-key',
        sessionId: 'session-1',
        username: 'candidate_one'
      })
    ).resolves.toEqual({
      kind: 'success',
      request: {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'candidate-1',
        requestId: 'request-1',
        requesterUserId: 'session-user',
        status: 'pending'
      }
    });

    await expect(
      acceptFriendRequest({
        idempotencyKey: 'accept-key',
        requestId: 'request-1',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      friendship: {
        createdAt: '2026-03-15T20:05:00.000Z',
        friendshipId: 'friendship-1',
        userIdA: 'candidate-1',
        userIdB: 'session-user'
      },
      kind: 'success'
    });

    await expect(
      declineFriendRequest({
        idempotencyKey: 'decline-key',
        requestId: 'request-2',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success',
      request: {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'candidate-1',
        requestId: 'request-2',
        requesterUserId: 'session-user',
        status: 'declined',
        updatedAt: '2026-03-15T20:06:00.000Z'
      }
    });

    await expect(
      removeFriend({
        friendUserId: 'friend-1',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      kind: 'success',
      removed: true
    });

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/friends', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'GET'
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/friends/requests', {
      body: JSON.stringify({
        username: 'candidate_one'
      }),
      headers: {
        'content-type': 'application/json',
        'idempotency-key': 'request-key',
        'x-session-id': 'session-1'
      },
      method: 'POST'
    });
  });

  it('maps error responses and throws on unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'FRIENDS_SERVICE_UNAVAILABLE',
            message: 'Friends list unavailable.',
            retryable: true
          }),
          {
            status: 503
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'USER_NOT_FOUND',
            message: 'User not found.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'REQUEST_EXPIRED',
            message: 'That friend request has expired.'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'NOT_FRIENDS',
            message: 'That player is not in your friends list.'
          }),
          {
            status: 404
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DUPLICATE_REQUEST',
            message: 'A pending friend request already exists for this player pair.'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVALID_REQUEST',
            message: 'Only pending friend requests can be declined.'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird summary' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird search' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird create' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird accept' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird decline' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird remove' }), {
          status: 418
        })
      );

    await expect(
      getFriendsSummary({
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'FRIENDS_SERVICE_UNAVAILABLE',
      kind: 'error',
      message: 'Friends list unavailable.',
      retryable: true
    });

    await expect(
      searchFriendUsers({
        query: 'missing',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'USER_NOT_FOUND',
      kind: 'error',
      message: 'User not found.',
      retryable: undefined
    });

    await expect(
      acceptFriendRequest({
        requestId: 'request-1',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'REQUEST_EXPIRED',
      kind: 'error',
      message: 'That friend request has expired.',
      retryable: undefined
    });

    await expect(
      removeFriend({
        friendUserId: 'friend-1',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'NOT_FRIENDS',
      kind: 'error',
      message: 'That player is not in your friends list.',
      retryable: undefined
    });
    await expect(
      sendFriendRequest({
        sessionId: 'session-1',
        username: 'candidate'
      })
    ).resolves.toEqual({
      errorCode: 'DUPLICATE_REQUEST',
      kind: 'error',
      message: 'A pending friend request already exists for this player pair.',
      retryable: undefined
    });
    await expect(
      declineFriendRequest({
        requestId: 'request-2',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'INVALID_REQUEST',
      kind: 'error',
      message: 'Only pending friend requests can be declined.',
      retryable: undefined
    });

    await expect(
      getFriendsSummary({
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected friends summary response/i);
    await expect(
      searchFriendUsers({
        query: 'missing',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected friend search response/i);
    await expect(
      sendFriendRequest({
        sessionId: 'session-1',
        username: 'candidate'
      })
    ).rejects.toThrow(/unexpected friend request create response/i);
    await expect(
      acceptFriendRequest({
        requestId: 'request-1',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected friend request accept response/i);
    await expect(
      declineFriendRequest({
        requestId: 'request-2',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected friend request decline response/i);
    await expect(
      removeFriend({
        friendUserId: 'friend-1',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected friend removal response/i);
  });
});
