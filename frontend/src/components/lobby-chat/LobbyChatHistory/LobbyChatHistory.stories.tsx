/* Purpose: Document the lobby-chat history view for empty, active, and locked scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { LobbyChatHistory } from './LobbyChatHistory';

const meta = {
  component: LobbyChatHistory,
  title: 'Lobby Chat/History'
} satisfies Meta<typeof LobbyChatHistory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Populated: Story = {
  args: {
    messages: [
      {
        clientMessageId: 'chat-1',
        content: 'Ready to start?',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      },
      {
        clientMessageId: 'chat-2',
        content: 'Ready when you are.',
        createdAt: '2026-03-16T18:00:02.000Z',
        deliverySequence: 2,
        lobbyId: 'LOBBY123',
        messageId: 'message-2',
        senderDisplayName: 'Guest-1234',
        senderId: 'guest:1234'
      }
    ]
  }
};

export const Locked: Story = {
  args: {
    isLocked: true,
    messages: [
      {
        clientMessageId: 'chat-1',
        content: 'Final pre-match note.',
        createdAt: '2026-03-16T18:00:00.000Z',
        deliverySequence: 1,
        lobbyId: 'LOBBY123',
        messageId: 'message-1',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      }
    ]
  }
};
