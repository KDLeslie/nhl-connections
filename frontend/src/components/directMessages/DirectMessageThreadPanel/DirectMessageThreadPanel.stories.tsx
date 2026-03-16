/* Purpose: Document the UC-24 thread panel for empty and active conversation states. */
import type { Meta, StoryObj } from '@storybook/react';
import { DirectMessageThreadPanel } from './DirectMessageThreadPanel';

const meta = {
  component: DirectMessageThreadPanel,
  title: 'DirectMessages/ThreadPanel'
} satisfies Meta<typeof DirectMessageThreadPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  args: {
    friendName: 'Casey',
    messages: [],
    onSend: async () => ({
      clearComposer: true
    })
  }
};

export const Active: Story = {
  args: {
    friendName: 'Morgan',
    messages: [
      {
        clientMessageId: 'dm-1',
        content: 'Meet in the lobby?',
        createdAt: '2026-03-16T20:00:00.000Z',
        deliveryState: 'delivered_online',
        messageId: 'message-1',
        recipientId: 'friend-1',
        senderId: 'sender-1',
        threadId: 'thread-1'
      }
    ],
    onSend: async () => ({
      clearComposer: true
    })
  }
};

