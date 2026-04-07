/* Purpose: Verify the UC-20 spectate-invite client maps friend-list, create, and accept responses into UI-friendly unions. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptSpectateInvite,
  createSpectateInvites,
  getReceivedSpectateInvites,
  getSpectateInviteFriends
} from './spectateInviteClient';

describe('spectateInviteClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps a successful spectate friend-list response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          friends: [
            {
              activeInviteStatus: null,
              displayName: 'Online Friend',
              inviteState: 'available',
              isOnline: true,
              lastSeenAt: '2026-03-24T17:59:00.000Z',
              userId: 'account-friend'
            }
          ],
          matchId: 'match-1'
        }),
        {
          status: 200
        }
      )
    );

    const result = await getSpectateInviteFriends({
      matchId: 'match-1',
      sessionId: 'session-1'
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/matches/match-1/spectate-friends', {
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
          isOnline: true,
          lastSeenAt: '2026-03-24T17:59:00.000Z',
          userId: 'account-friend'
        }
      ],
      kind: 'success',
      matchId: 'match-1'
    });
  });

  it('maps received spectate invites and their error branches', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            invites: [
              {
                deliveryChannel: 'mixed',
                deliveryStatus: 'queued',
                expiresAt: '2026-03-25T18:00:00.000Z',
                inviteId: 'spectate-1',
                matchId: 'match-1',
                senderDisplayName: 'HostUser',
                senderUserId: 'account-host',
                sentAt: '2026-03-25T17:55:00.000Z',
                status: 'queued'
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
            errorCode: 'SPECTATE_INVITES_UNAVAILABLE',
            message: 'Received invites are unavailable right now.',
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
            errorCode: 'UNKNOWN',
            message: 'Unexpected failure.'
          }),
          {
            status: 500
          }
        )
      );

    await expect(
      getReceivedSpectateInvites({
        sessionId: 'session-friend'
      })
    ).resolves.toEqual({
      invites: [
        {
          deliveryChannel: 'mixed',
          deliveryStatus: 'queued',
          expiresAt: '2026-03-25T18:00:00.000Z',
          inviteId: 'spectate-1',
          matchId: 'match-1',
          senderDisplayName: 'HostUser',
          senderUserId: 'account-host',
          sentAt: '2026-03-25T17:55:00.000Z',
          status: 'queued'
        }
      ],
      kind: 'success'
    });

    await expect(
      getReceivedSpectateInvites({
        sessionId: 'session-friend'
      })
    ).resolves.toEqual({
      errorCode: 'SPECTATE_INVITES_UNAVAILABLE',
      kind: 'error',
      message: 'Received invites are unavailable right now.',
      retryable: true
    });

    await expect(
      getReceivedSpectateInvites({
        sessionId: 'session-friend'
      })
    ).rejects.toThrow(/unexpected received spectate invites response/i);
  });

  it('maps create and accept success responses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            invites: [
              {
                deliveryChannel: 'mixed',
                deliveryStatus: 'delivered',
                expiresAt: '2026-03-25T18:00:00.000Z',
                friendUserId: 'account-friend',
                inviteId: 'invite-1',
                matchId: 'match-1',
                senderUserId: 'account-host',
                status: 'delivered'
              }
            ],
            matchId: 'match-1'
          }),
          {
            status: 200
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            connected: true,
            inviteId: 'invite-1',
            matchId: 'match-1',
            spectatorUserId: 'account-friend',
            status: 'accepted'
          }),
          {
            status: 200
          }
        )
      );

    await expect(
      createSpectateInvites({
        friendUserIds: ['account-friend'],
        matchId: 'match-1',
        sessionId: 'session-host'
      })
    ).resolves.toEqual({
      invites: [
        {
          deliveryChannel: 'mixed',
          deliveryStatus: 'delivered',
          expiresAt: '2026-03-25T18:00:00.000Z',
          friendUserId: 'account-friend',
          inviteId: 'invite-1',
          matchId: 'match-1',
          senderUserId: 'account-host',
          status: 'delivered'
        }
      ],
      kind: 'success',
      matchId: 'match-1'
    });

    await expect(
      acceptSpectateInvite({
        inviteId: 'invite-1',
        matchId: 'match-1',
        sessionId: 'session-friend'
      })
    ).resolves.toEqual({
      invite: {
        connected: true,
        inviteId: 'invite-1',
        matchId: 'match-1',
        spectatorUserId: 'account-friend',
        status: 'accepted'
      },
      kind: 'success'
    });
  });

  it('maps error responses and throws on unexpected statuses', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'FORBIDDEN',
            message: 'You cannot invite spectators for this match.'
          }),
          {
            status: 403
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'DELIVERY_FAILED',
            message: 'Invite delivery failed.',
            retryAfterSeconds: 30,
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
            errorCode: 'CAPACITY_REACHED',
            message: 'Spectator capacity reached.'
          }),
          {
            status: 409
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'UNKNOWN',
            message: 'Unexpected failure.'
          }),
          {
            status: 500
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'UNKNOWN',
            message: 'Unexpected failure.'
          }),
          {
            status: 500
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            errorCode: 'UNKNOWN',
            message: 'Unexpected failure.'
          }),
          {
            status: 500
          }
        )
      );

    await expect(
      getSpectateInviteFriends({
        matchId: 'match-2',
        sessionId: 'session-host'
      })
    ).resolves.toEqual({
      errorCode: 'FORBIDDEN',
      kind: 'error',
      message: 'You cannot invite spectators for this match.'
    });

    await expect(
      createSpectateInvites({
        friendUserIds: ['account-friend'],
        matchId: 'match-2',
        sessionId: 'session-host'
      })
    ).resolves.toEqual({
      errorCode: 'DELIVERY_FAILED',
      kind: 'error',
      message: 'Invite delivery failed.',
      retryAfterSeconds: 30,
      retryable: true
    });

    await expect(
      acceptSpectateInvite({
        inviteId: 'invite-2',
        matchId: 'match-2',
        sessionId: 'session-friend'
      })
    ).resolves.toEqual({
      errorCode: 'CAPACITY_REACHED',
      kind: 'error',
      message: 'Spectator capacity reached.'
    });

    await expect(
      acceptSpectateInvite({
        inviteId: 'invite-3',
        matchId: 'match-2',
        sessionId: 'session-friend'
      })
    ).rejects.toThrow(/unexpected spectate invite accept response/i);

    await expect(
      getSpectateInviteFriends({
        matchId: 'match-3',
        sessionId: 'session-host'
      })
    ).rejects.toThrow(/unexpected spectate invite friend-list response/i);

    await expect(
      createSpectateInvites({
        friendUserIds: ['account-friend'],
        matchId: 'match-3',
        sessionId: 'session-host'
      })
    ).rejects.toThrow(/unexpected spectate invite create response/i);
  });
});
