/* Purpose: Document leaderboard empty and temporary-unavailable notices for reviewable UI state coverage. */
import type { Meta, StoryObj } from '@storybook/react';
import { LeaderboardStatusNotice } from './LeaderboardStatusNotice';

const meta = {
  component: LeaderboardStatusNotice,
  title: 'Leaderboard/LeaderboardStatusNotice'
} satisfies Meta<typeof LeaderboardStatusNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TemporaryUnavailable: Story = {
  args: {
    manualRetryAvailable: true,
    message: 'Competitive leaderboard is temporarily unavailable. We will retry automatically.',
    nextAutoRetrySeconds: 5,
    panelState: 'temporary_unavailable',
    stateMessageKey: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
  }
};

export const EmptyView: Story = {
  args: {
    availableFallbackViews: [
      {
        qualifier: null,
        scope: 'global'
      },
      {
        qualifier: 'na',
        scope: 'regional'
      }
    ],
    panelState: 'empty',
    stateMessageKey: 'COMPETITIVE_LEADERBOARD_EMPTY'
  }
};
