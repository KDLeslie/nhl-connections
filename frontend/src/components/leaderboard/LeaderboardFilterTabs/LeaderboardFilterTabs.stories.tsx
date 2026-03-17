/* Purpose: Document global/regional/seasonal leaderboard tab controls for UC-29 Storybook review. */
import type { Meta, StoryObj } from '@storybook/react';
import { LeaderboardFilterTabs } from './LeaderboardFilterTabs';

const meta = {
  component: LeaderboardFilterTabs,
  title: 'Leaderboard/LeaderboardFilterTabs'
} satisfies Meta<typeof LeaderboardFilterTabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GlobalActive: Story = {
  args: {
    activeScope: 'global',
    onViewSelected: () => undefined,
    regionalQualifier: 'na',
    seasonalQualifier: '2026'
  }
};

export const SeasonalActive: Story = {
  args: {
    activeScope: 'seasonal',
    onViewSelected: () => undefined,
    regionalQualifier: 'eu',
    seasonalQualifier: '2025'
  }
};
