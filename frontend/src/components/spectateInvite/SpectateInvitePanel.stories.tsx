/* Purpose: Document the UC-20 spectate invite panel for default, queued, and already-spectating states. */
import type { Meta, StoryObj } from '@storybook/react';
import { SpectateInvitePanel } from './SpectateInvitePanel';

const meta = {
  args: {
    friends: [
      {
        activeInviteStatus: null,
        displayName: 'Online Friend',
        inviteState: 'available',
        isOnline: true,
        lastSeenAt: '2026-03-24T18:00:00.000Z',
        userId: 'account-online'
      },
      {
        activeInviteStatus: 'queued',
        displayName: 'Offline Friend',
        inviteState: 'already_invited',
        isOnline: false,
        lastSeenAt: '2026-03-24T17:20:00.000Z',
        userId: 'account-offline'
      },
      {
        activeInviteStatus: null,
        displayName: 'Active Spectator',
        inviteState: 'already_spectating',
        isOnline: true,
        lastSeenAt: '2026-03-24T17:58:00.000Z',
        userId: 'account-spectator'
      }
    ],
    inviteStatuses: [
      {
        deliveryChannel: 'push',
        deliveryStatus: 'queued',
        expiresAt: '2026-03-25T18:00:00.000Z',
        friendUserId: 'account-offline',
        inviteId: 'invite-offline',
        matchId: 'match-story',
        senderUserId: 'account-host',
        status: 'queued'
      }
    ],
    onInvite: async () => undefined
  },
  component: SpectateInvitePanel,
  title: 'Match/SpectateInvitePanel'
} satisfies Meta<typeof SpectateInvitePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DeliveryError: Story = {
  args: {
    errorMessage: 'The notification service is unavailable. Retry the failed selections shortly.'
  }
};
