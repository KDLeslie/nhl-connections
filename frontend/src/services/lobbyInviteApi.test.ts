/* Purpose: Verify the UC-19 lobby-invite client maps friend-list, create, and accept responses into UI-friendly unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptLobbyInvite,
  createLobbyInvites,
  getLobbyInviteFriends,
  getReceivedLobbyInvites
} from './lobbyInviteApi';

describe('lobbyInviteApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps a successful friend-list response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          friends: [
            {
              activeInviteStatus: null,
              displayName: 'Online Friend',
              inviteState: 'available',
              lastSeenAt: '2026-03-15T18:00:00.000Z',
              onlineStatus: 'online',
              playerId: 'account-online'
            }
          ]
        }),
        {
          status: 200
        }
      )
    );

    const result = await getLobbyInviteFriends({
      lobbyId: 'LOBBY123',
      sessionId: 'session-1'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/lobbies/LOBBY123/friends', {
      headers: {
        'x-session-id': 'session-1'
      },
      method: 'GET'
    });
    expect(result).toEqual({
      friends: [
        {
          activeInviteStatus: null,
          displayName: 'Online Friend',
          inviteState: 'available',
          lastSeenAt: '2026-03-15T18:00:00.000Z',
          onlineStatus: 'online',
          playerId: 'account-online'
        }
      ],
      kind: 'success'
    });
  });

  it('maps a successful received-invites response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          invites: [
            {
              expiresAt: '2026-03-16T18:00:00.000Z',
              inviteCode: 'INVITE123',
              inviteId: 'invite-1',
              inviteLink: 'https://example.test/lobbies/join/INVITE123',
              inviterDisplayName: 'friend_alpha',
              lobbyId: 'LOBBY123',
              message: 'Join us',
              reservationExpiresAt: null,
              sentAt: '2026-03-15T18:00:00.000Z',
              status: 'delivered'
            }
          ]
        }),
        {
          status: 200
        }
      )
    );

    const result = await getReceivedLobbyInvites({
      sessionId: 'session-2'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/lobby-invites/received', {
      headers: {
        'x-session-id': 'session-2'
      },
      method: 'GET'
    });
    expect(result).toEqual({
      invites: [
        {
          expiresAt: '2026-03-16T18:00:00.000Z',
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          inviterDisplayName: 'friend_alpha',
          lobbyId: 'LOBBY123',
          message: 'Join us',
          reservationExpiresAt: null,
          sentAt: '2026-03-15T18:00:00.000Z',
          status: 'delivered'
        }
      ],
      kind: 'success'
    });
  });

  it('maps create and accept success responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            invites: [
              {
                deliveryChannel: 'in_app',
                expiresAt: '2026-03-16T18:00:00.000Z',
                friendId: 'account-online',
                inviteId: 'invite-1',
                status: 'delivered'
              }
            ]
          }),
          {
            status: 201
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            inviteCode: 'INVITE123',
            inviteId: 'invite-1',
            inviteLink: 'https://example.test/lobbies/join/INVITE123',
            joinStatus: 'joined',
            lobbyId: 'LOBBY123',
            reservationExpiresAt: '2026-03-15T18:02:00.000Z'
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      createLobbyInvites({
        friendIds: ['account-online'],
        lobbyId: 'LOBBY123',
        message: 'Join my lobby',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      invites: [
        {
          deliveryChannel: 'in_app',
          expiresAt: '2026-03-16T18:00:00.000Z',
          friendId: 'account-online',
          inviteId: 'invite-1',
          status: 'delivered'
        }
      ],
      kind: 'success'
    });

    await expect(
      acceptLobbyInvite({
        inviteId: 'invite-1',
        lobbyId: 'LOBBY123',
        sessionId: 'session-2'
      })
    ).resolves.toEqual({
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
  });

  it('maps error responses and throws on unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DELIVERY_FAILED',
            message: 'Retry the invite shortly.',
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
            errorCode: 'FRIEND_ALREADY_INVITED',
            message: 'Invite already exists.',
            retryable: false
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVITE_EXPIRED',
            message: 'Invite expired.',
            retryable: false
          }),
          {
            status: 410
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'INVITE_EXPIRED',
            message: 'Invite expired.',
            retryable: false
          }),
          {
            status: 410
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'weird' }), {
          status: 418
        })
      );

    await expect(
      getReceivedLobbyInvites({
        sessionId: 'session-3'
      })
    ).resolves.toEqual({
      errorCode: 'DELIVERY_FAILED',
      kind: 'error',
      message: 'Retry the invite shortly.',
      retryable: true
    });

    await expect(
      getLobbyInviteFriends({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'FRIEND_ALREADY_INVITED',
      kind: 'error',
      message: 'Invite already exists.',
      retryable: false
    });

    await expect(
      createLobbyInvites({
        friendIds: ['account-online'],
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).resolves.toEqual({
      errorCode: 'INVITE_EXPIRED',
      kind: 'error',
      message: 'Invite expired.',
      retryable: false
    });

    await expect(
      acceptLobbyInvite({
        inviteId: 'invite-1',
        lobbyId: 'LOBBY123',
        sessionId: 'session-2'
      })
    ).resolves.toEqual({
      errorCode: 'INVITE_EXPIRED',
      kind: 'error',
      message: 'Invite expired.',
      retryable: false
    });

    await expect(
      getLobbyInviteFriends({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected lobby invite friend-list response/i);
  });

  it('throws on unexpected list, create, and accept responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'strange inbox response' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'strange friend-list response' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'strange create response' }), {
          status: 418
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'strange accept response' }), {
          status: 418
        })
      );

    await expect(
      getReceivedLobbyInvites({
        sessionId: 'session-2'
      })
    ).rejects.toThrow(/unexpected received lobby invites response/i);

    await expect(
      getLobbyInviteFriends({
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected lobby invite friend-list response/i);

    await expect(
      createLobbyInvites({
        friendIds: ['account-online'],
        lobbyId: 'LOBBY123',
        sessionId: 'session-1'
      })
    ).rejects.toThrow(/unexpected lobby invite create response/i);

    await expect(
      acceptLobbyInvite({
        inviteId: 'invite-1',
        lobbyId: 'LOBBY123',
        sessionId: 'session-2'
      })
    ).rejects.toThrow(/unexpected lobby invite accept response/i);
  });
});
