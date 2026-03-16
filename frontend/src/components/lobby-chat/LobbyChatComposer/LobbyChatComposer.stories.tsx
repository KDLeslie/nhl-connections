/* Purpose: Document the lobby-chat composer for active and blocked-state scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { LobbyChatComposer } from './LobbyChatComposer';

const meta = {
  args: {
    onSend: async () => undefined
  },
  component: LobbyChatComposer,
  title: 'Lobby Chat/Composer'
} satisfies Meta<typeof LobbyChatComposer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Muted: Story = {
  args: {
    permissionState: 'muted'
  }
};

export const Locked: Story = {
  args: {
    isLocked: true
  }
};
