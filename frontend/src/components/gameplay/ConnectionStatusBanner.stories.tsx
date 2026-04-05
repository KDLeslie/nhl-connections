/* Purpose: Document UC-46 opponent connection-status banner states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConnectionStatusBanner } from './ConnectionStatusBanner';

const meta: Meta<typeof ConnectionStatusBanner> = {
  component: ConnectionStatusBanner,
  title: 'Gameplay/ConnectionStatusBanner'
};

export default meta;
type Story = StoryObj<typeof ConnectionStatusBanner>;

export const OpponentDisconnected: Story = {
  args: {
    opponentId: 'opponent-42',
    statusText: 'Opponent opponent-42 disconnected.',
    statusType: 'opponent_disconnected'
  }
};

export const OpponentReconnected: Story = {
  args: {
    occurredAt: '2026-04-01T12:00:00.000Z',
    opponentId: 'opponent-42',
    statusType: 'opponent_reconnected'
  }
};
