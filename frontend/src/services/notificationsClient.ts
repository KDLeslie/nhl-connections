/* Purpose: Aggregate app-level friend, invite, spectate, and chat notifications for the routed shell. */
import { getDirectMessageInbox } from './directMessages/directMessageClient';
import { getFriendsSummary } from './friendsClient';
import { getReceivedLobbyInvites } from './lobbyInviteApi';
import type { ProfileSessionContext } from './profileApiClient';
import { getReceivedSpectateInvites } from './spectateInviteClient';

export type AppNotificationItem =
  | {
      actionLabel: 'Open chat';
      createdAt: string;
      friendUserId: string;
      id: string;
      kind: 'direct_message';
      message: string;
      title: string;
    }
  | {
      actionLabel: 'Open friends';
      createdAt: string;
      id: string;
      kind: 'friend_request';
      message: string;
      title: string;
    }
  | {
      actionLabel: 'Open friends';
      createdAt: string;
      id: string;
      kind: 'private_lobby_invite';
      message: string;
      title: string;
    }
  | {
      actionLabel: 'Open friends';
      createdAt: string;
      id: string;
      kind: 'spectate_invite';
      message: string;
      title: string;
    };

export interface AppNotificationFeed {
  items: AppNotificationItem[];
}

function isRegisteredSession(
  sessionContext: ProfileSessionContext | null | undefined
): sessionContext is Extract<ProfileSessionContext, { playerType: 'registered_user' }> {
  return sessionContext?.playerType === 'registered_user';
}

function truncateMessagePreview(content: string) {
  const normalized = content.trim();
  if (normalized.length <= 72) {
    return normalized;
  }

  return `${normalized.slice(0, 69)}...`;
}

export async function getAppNotificationFeed({
  sessionContext
}: {
  sessionContext: ProfileSessionContext | null;
}): Promise<AppNotificationFeed> {
  if (!isRegisteredSession(sessionContext)) {
    return {
      items: []
    };
  }

  const [friendsSummaryResult, lobbyInvitesResult, spectateInvitesResult, directMessageInboxResult] =
    await Promise.allSettled([
      getFriendsSummary({
        sessionId: sessionContext.sessionId
      }),
      getReceivedLobbyInvites({
        sessionId: sessionContext.sessionId
      }),
      getReceivedSpectateInvites({
        sessionId: sessionContext.sessionId
      }),
      getDirectMessageInbox({
        sessionContext
      })
    ]);

  const friendNameById = new Map<string, string>();
  const items: AppNotificationItem[] = [];

  if (
    friendsSummaryResult.status === 'fulfilled' &&
    friendsSummaryResult.value.kind === 'success'
  ) {
    for (const friend of friendsSummaryResult.value.friends) {
      friendNameById.set(friend.userId, friend.username);
    }

    for (const request of friendsSummaryResult.value.incomingRequests) {
      items.push({
        actionLabel: 'Open friends',
        createdAt: request.expiresAt,
        id: `friend-request:${request.requestId}`,
        kind: 'friend_request',
        message: `${request.username} sent you a friend request.`,
        title: 'Friend request'
      });
    }
  }

  if (
    lobbyInvitesResult.status === 'fulfilled' &&
    lobbyInvitesResult.value.kind === 'success'
  ) {
    for (const invite of lobbyInvitesResult.value.invites) {
      items.push({
        actionLabel: 'Open friends',
        createdAt: invite.sentAt,
        id: `private-lobby-invite:${invite.inviteId}`,
        kind: 'private_lobby_invite',
        message: invite.opensAsSpectator
          ? `${invite.inviterDisplayName} invited you to watch a live private match.`
          : `${invite.inviterDisplayName} invited you to join a private lobby.`,
        title: invite.opensAsSpectator ? 'Spectator-ready lobby invite' : 'Private lobby invite'
      });
    }
  }

  if (
    spectateInvitesResult.status === 'fulfilled' &&
    spectateInvitesResult.value.kind === 'success'
  ) {
    for (const invite of spectateInvitesResult.value.invites) {
      items.push({
        actionLabel: 'Open friends',
        createdAt: invite.sentAt,
        id: `spectate-invite:${invite.inviteId}`,
        kind: 'spectate_invite',
        message: `${invite.senderDisplayName} invited you to spectate a live match.`,
        title: 'Spectate invite'
      });
    }
  }

  if (
    directMessageInboxResult.status === 'fulfilled' &&
    directMessageInboxResult.value.kind === 'success'
  ) {
    for (const entry of directMessageInboxResult.value.items) {
      const friendName = friendNameById.get(entry.friendUserId) ?? 'Friend';
      items.push({
        actionLabel: 'Open chat',
        createdAt: entry.message.createdAt,
        friendUserId: entry.friendUserId,
        id: `direct-message:${entry.message.messageId}`,
        kind: 'direct_message',
        message: `${friendName}: ${truncateMessagePreview(entry.message.content)}`,
        title: 'New message'
      });
    }
  }

  return {
    items: items.sort(
      (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
    )
  };
}
