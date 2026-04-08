/* Purpose: Verify app-level notifications aggregate friend, invite, spectate, and DM sources for registered sessions. */
import { afterEach, describe, expect, it, vi } from 'vitest';

const {
  getDirectMessageInboxMock,
  getFriendsSummaryMock,
  getReceivedLobbyInvitesMock,
  getReceivedSpectateInvitesMock
} = vi.hoisted(() => ({
  getDirectMessageInboxMock: vi.fn(),
  getFriendsSummaryMock: vi.fn(),
  getReceivedLobbyInvitesMock: vi.fn(),
  getReceivedSpectateInvitesMock: vi.fn()
}));

vi.mock('./directMessages/directMessageClient', () => ({
  getDirectMessageInbox: (...args: unknown[]) => getDirectMessageInboxMock(...args)
}));

vi.mock('./friendsClient', () => ({
  getFriendsSummary: (...args: unknown[]) => getFriendsSummaryMock(...args)
}));

vi.mock('./lobbyInviteApi', () => ({
  getReceivedLobbyInvites: (...args: unknown[]) => getReceivedLobbyInvitesMock(...args)
}));

vi.mock('./spectateInviteClient', () => ({
  getReceivedSpectateInvites: (...args: unknown[]) => getReceivedSpectateInvitesMock(...args)
}));

import { getAppNotificationFeed } from './notificationsClient';

describe('notificationsClient', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns an empty feed for unauthenticated and guest sessions without loading remote sources', async () => {
    await expect(
      getAppNotificationFeed({
        sessionContext: null
      })
    ).resolves.toEqual({
      items: []
    });

    await expect(
      getAppNotificationFeed({
        sessionContext: {
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }
      })
    ).resolves.toEqual({
      items: []
    });

    expect(getFriendsSummaryMock).not.toHaveBeenCalled();
    expect(getReceivedLobbyInvitesMock).not.toHaveBeenCalled();
    expect(getReceivedSpectateInvitesMock).not.toHaveBeenCalled();
    expect(getDirectMessageInboxMock).not.toHaveBeenCalled();
  });

  it('aggregates and sorts friend, lobby, spectate, and direct-message notifications', async () => {
    getFriendsSummaryMock.mockResolvedValue({
      friends: [
        {
          activity: null,
          isOnline: true,
          lastSeenAt: '2026-04-06T19:59:00.000Z',
          userId: 'friend-1',
          username: 'Taylor'
        }
      ],
      incomingRequests: [
        {
          expiresAt: '2026-04-06T20:15:00.000Z',
          requestId: 'request-1',
          requesterUserId: 'friend-requester-1',
          status: 'pending',
          username: 'Jordan'
        }
      ],
      kind: 'success',
      outgoingRequests: []
    });
    getReceivedLobbyInvitesMock.mockResolvedValue({
      invites: [
        {
          expiresAt: '2026-04-06T21:15:00.000Z',
          inviteCode: 'INVITE123',
          inviteId: 'invite-1',
          inviteLink: 'https://example.test/lobbies/join/INVITE123',
          inviterDisplayName: 'Morgan',
          lobbyId: 'LOBBY-1',
          message: null,
          opensAsSpectator: false,
          reservationExpiresAt: null,
          sentAt: '2026-04-06T20:30:00.000Z',
          status: 'delivered'
        },
        {
          expiresAt: '2026-04-06T21:20:00.000Z',
          inviteCode: 'INVITE999',
          inviteId: 'invite-2',
          inviteLink: 'https://example.test/lobbies/join/INVITE999',
          inviterDisplayName: 'Casey',
          lobbyId: 'LOBBY-2',
          message: null,
          opensAsSpectator: true,
          reservationExpiresAt: null,
          sentAt: '2026-04-06T20:40:00.000Z',
          status: 'delivered'
        }
      ],
      kind: 'success'
    });
    getReceivedSpectateInvitesMock.mockResolvedValue({
      invites: [
        {
          deliveryChannel: 'mixed',
          deliveryStatus: 'queued',
          expiresAt: '2026-04-06T21:25:00.000Z',
          inviteId: 'spectate-1',
          matchId: 'MATCH-1',
          senderDisplayName: 'Robin',
          senderUserId: 'host-1',
          sentAt: '2026-04-06T20:35:00.000Z',
          status: 'queued'
        }
      ],
      kind: 'success'
    });
    getDirectMessageInboxMock.mockResolvedValue({
      items: [
        {
          friendUserId: 'friend-1',
          message: {
            clientMessageId: 'client-1',
            content: `  ${'A'.repeat(80)}  `,
            createdAt: '2026-04-06T20:50:00.000Z',
            deliveryState: 'delivered_online',
            messageId: 'message-1',
            recipientId: 'account-1',
            senderId: 'friend-1',
            threadId: 'thread-1'
          }
        },
        {
          friendUserId: 'friend-unknown',
          message: {
            clientMessageId: 'client-2',
            content: 'Need a sub?',
            createdAt: '2026-04-06T20:45:00.000Z',
            deliveryState: 'pending_offline_delivery',
            messageId: 'message-2',
            recipientId: 'account-1',
            senderId: 'friend-unknown',
            threadId: 'thread-2'
          }
        }
      ],
      kind: 'success'
    });

    const result = await getAppNotificationFeed({
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(getFriendsSummaryMock).toHaveBeenCalledWith({
      sessionId: 'session-1'
    });
    expect(getReceivedLobbyInvitesMock).toHaveBeenCalledWith({
      sessionId: 'session-1'
    });
    expect(getReceivedSpectateInvitesMock).toHaveBeenCalledWith({
      sessionId: 'session-1'
    });
    expect(getDirectMessageInboxMock).toHaveBeenCalledWith({
      sessionContext: {
        playerType: 'registered_user',
        sessionId: 'session-1'
      }
    });

    expect(result.items).toEqual([
      {
        actionLabel: 'Open chat',
        createdAt: '2026-04-06T20:50:00.000Z',
        friendUserId: 'friend-1',
        id: 'direct-message:message-1',
        kind: 'direct_message',
        message: `Taylor: ${'A'.repeat(69)}...`,
        title: 'New message'
      },
      {
        actionLabel: 'Open chat',
        createdAt: '2026-04-06T20:45:00.000Z',
        friendUserId: 'friend-unknown',
        id: 'direct-message:message-2',
        kind: 'direct_message',
        message: 'Friend: Need a sub?',
        title: 'New message'
      },
      {
        actionLabel: 'Open friends',
        createdAt: '2026-04-06T20:40:00.000Z',
        id: 'private-lobby-invite:invite-2',
        kind: 'private_lobby_invite',
        message: 'Casey invited you to watch a live private match.',
        title: 'Spectator-ready lobby invite'
      },
      {
        actionLabel: 'Open friends',
        createdAt: '2026-04-06T20:35:00.000Z',
        id: 'spectate-invite:spectate-1',
        kind: 'spectate_invite',
        message: 'Robin invited you to spectate a live match.',
        title: 'Spectate invite'
      },
      {
        actionLabel: 'Open friends',
        createdAt: '2026-04-06T20:30:00.000Z',
        id: 'private-lobby-invite:invite-1',
        kind: 'private_lobby_invite',
        message: 'Morgan invited you to join a private lobby.',
        title: 'Private lobby invite'
      },
      {
        actionLabel: 'Open friends',
        createdAt: '2026-04-06T20:15:00.000Z',
        id: 'friend-request:request-1',
        kind: 'friend_request',
        message: 'Jordan sent you a friend request.',
        title: 'Friend request'
      }
    ]);
  });

  it('ignores rejected or error-valued source responses when building the feed', async () => {
    getFriendsSummaryMock.mockRejectedValue(new Error('offline'));
    getReceivedLobbyInvitesMock.mockResolvedValue({
      errorCode: 'INVITES_UNAVAILABLE',
      kind: 'error',
      message: 'Lobby invites unavailable.'
    });
    getReceivedSpectateInvitesMock.mockResolvedValue({
      errorCode: 'SPECTATE_UNAVAILABLE',
      kind: 'error',
      message: 'Spectate invites unavailable.'
    });
    getDirectMessageInboxMock.mockRejectedValue(new Error('offline'));

    await expect(
      getAppNotificationFeed({
        sessionContext: {
          playerType: 'registered_user',
          sessionId: 'session-2'
        }
      })
    ).resolves.toEqual({
      items: []
    });
  });
});
