/* Purpose: Document the private-lobby invite panel for active and regenerate-error states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PrivateLobbyInvitePanel } from './PrivateLobbyInvitePanel';

const meta = {
  args: {
    inviteCode: 'FACEOFF7',
    inviteExpiresAt: '2026-03-16T19:00:00.000Z',
    inviteLink: 'https://example.test/lobbies/join/FACEOFF7',
    onRegenerate: async () => undefined
  },
  component: PrivateLobbyInvitePanel,
  title: 'Private Lobby/Invite Panel'
} satisfies Meta<typeof PrivateLobbyInvitePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const RegenerationError: Story = {
  args: {
    errorMessage: 'Invite regeneration is cooling down. Try again in 30 seconds.'
  }
};
