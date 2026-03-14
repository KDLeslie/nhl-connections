/* Purpose: Document the recent-games list for populated, empty, and unavailable profile states. */
import type { Meta, StoryObj } from '@storybook/react';
import { RecentGamesList } from './RecentGamesList';

const meta = {
  component: RecentGamesList,
  title: 'Profile/RecentGamesList'
} satisfies Meta<typeof RecentGamesList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    games: [
      {
        gameId: 'game-story-1',
        opponentLabel: 'Story Opponent',
        outcome: 'win',
        playedAt: '2026-03-14T12:00:00.000Z'
      }
    ]
  }
};

export const EmptyState: Story = {
  args: {
    games: []
  }
};

export const UnavailableState: Story = {
  args: {
    missing: true
  }
};
