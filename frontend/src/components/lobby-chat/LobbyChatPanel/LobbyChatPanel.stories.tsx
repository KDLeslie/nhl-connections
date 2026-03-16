/* Purpose: Document the integrated lobby-chat panel in an active pre-match scenario. */
import type { Meta, StoryObj } from '@storybook/react';
import { LobbyChatPanel } from './LobbyChatPanel';

const meta = {
  args: {
    loadHistory: async () => ({
      history: {
        historyLimit: 50,
        lobbyId: 'LOBBY123',
        messages: [
          {
            clientMessageId: 'chat-1',
            content: 'Welcome to the lobby.',
            createdAt: '2026-03-16T18:00:00.000Z',
            deliverySequence: 1,
            lobbyId: 'LOBBY123',
            messageId: 'message-1',
            senderDisplayName: 'Host',
            senderId: 'account:host'
          }
        ]
      },
      kind: 'success' as const
    }),
    lobbyId: 'LOBBY123',
    sendMessage: async ({
      clientMessageId,
      content,
      lobbyId
    }: {
      clientMessageId: string;
      content: string;
      lobbyId: string;
    }) => ({
      kind: 'success' as const,
      message: {
        clientMessageId,
        content,
        createdAt: '2026-03-16T18:00:05.000Z',
        deliverySequence: 2,
        lobbyId,
        messageId: 'message-2',
        senderDisplayName: 'Host',
        senderId: 'account:host'
      }
    }),
    sessionContext: {
      playerType: 'registered_user',
      sessionId: 'session-1'
    }
  },
  component: LobbyChatPanel,
  title: 'Lobby Chat/Panel'
} satisfies Meta<typeof LobbyChatPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SignedOut: Story = {
  args: {
    sessionContext: null
  }
};
