/* Purpose: Document own-rank context variants for highlighted, separate-rank, and unranked states. */
import type { Meta, StoryObj } from '@storybook/react';
import { OwnRankSummary } from './OwnRankSummary';

const meta = {
  component: OwnRankSummary,
  title: 'Leaderboard/OwnRankSummary'
} satisfies Meta<typeof OwnRankSummary>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HighlightedInView: Story = {
  args: {
    ownRankContext: {
      contextState: 'highlighted_in_view',
      rankPosition: 1
    }
  }
};

export const SeparateRankSummary: Story = {
  args: {
    ownRankContext: {
      contextState: 'separate_rank_summary',
      rankPosition: 19
    }
  }
};

export const Unranked: Story = {
  args: {
    ownRankContext: {
      contextState: 'unranked',
      rankPosition: null
    }
  }
};
