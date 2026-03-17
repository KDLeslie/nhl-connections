/* Purpose: Document leaderboard row display variants for UC-29 visual review. */
import type { Meta, StoryObj } from '@storybook/react';
import { LeaderboardEntryRow } from './LeaderboardEntryRow';

const meta = {
  component: LeaderboardEntryRow,
  title: 'Leaderboard/LeaderboardEntryRow'
} satisfies Meta<typeof LeaderboardEntryRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const StandardEntry: Story = {
  args: {
    entry: {
      currentElo: 1520,
      isRequestingPlayer: false,
      lossCount: 3,
      playerId: 'account-story-1',
      playerName: 'story-player',
      rankPosition: 2,
      winCount: 11
    }
  }
};

export const RequestingPlayerEntry: Story = {
  args: {
    entry: {
      currentElo: 1490,
      isRequestingPlayer: true,
      lossCount: 4,
      playerId: 'account-story-self',
      playerName: 'you',
      rankPosition: 5,
      winCount: 8
    }
  }
};
