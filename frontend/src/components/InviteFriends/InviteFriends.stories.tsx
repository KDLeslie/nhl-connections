/* Purpose: Document the UC-19 invite-friends component for default, queued, and retry states. */
import type { Meta, StoryObj } from '@storybook/react';
import { InviteFriends } from './InviteFriends';

const meta = {
  args: {
    friends: [
      {
        activeInviteStatus: null,
        displayName: 'Online Linemate',
        inviteState: 'available',
        lastSeenAt: '2026-03-15T18:00:00.000Z',
        onlineStatus: 'online',
        playerId: 'account-online'
      },
      {
        activeInviteStatus: 'failed',
        displayName: 'Retryable Friend',
        inviteState: 'retry_available',
        lastSeenAt: '2026-03-15T17:55:00.000Z',
        onlineStatus: 'online',
        playerId: 'account-retry'
      },
      {
        activeInviteStatus: 'pending',
        displayName: 'Offline Friend',
        inviteState: 'already_invited',
        lastSeenAt: '2026-03-15T17:15:00.000Z',
        onlineStatus: 'offline',
        playerId: 'account-offline'
      }
    ],
    inviteStatuses: [
      {
        expiresAt: '2026-03-16T18:00:00.000Z',
        friendId: 'account-offline',
        inviteId: 'invite-offline',
        status: 'pending'
      }
    ],
    onInvite: async () => undefined
  },
  component: InviteFriends,
  title: 'Private Lobby/Invite Friends'
} satisfies Meta<typeof InviteFriends>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DeliveryError: Story = {
  args: {
    errorMessage: 'The notification service is unavailable. Retry the failed selections shortly.'
  }
};
