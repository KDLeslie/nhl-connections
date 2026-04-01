/* Purpose: Document the single-player practice chain panel for active and empty states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConnectionChainPanel } from './ConnectionChainPanel';

const meta = {
  component: ConnectionChainPanel,
  title: 'Practice/ConnectionChainPanel'
} satisfies Meta<typeof ConnectionChainPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ActiveChain: Story = {
  args: {
    chain: [
      {
        displayName: 'Sidney Crosby',
        playerId: '8471675'
      },
      {
        displayName: 'Evgeni Malkin',
        playerId: '8471215'
      },
      {
        displayName: 'Kris Letang',
        playerId: '8471724'
      }
    ],
    currentPlayerId: '8471215'
  }
};

export const EmptyChain: Story = {
  args: {
    chain: []
  }
};
