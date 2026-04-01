/* Purpose: Document finalized post-match rating outcome component states for UC-26. */
import type { Meta, StoryObj } from '@storybook/react';
import { PostMatchRatingOutcome } from './PostMatchRatingOutcome';

const meta: Meta<typeof PostMatchRatingOutcome> = {
  component: PostMatchRatingOutcome,
  title: 'CompetitiveRating/PostMatchRatingOutcome'
};

export default meta;

type Story = StoryObj<typeof PostMatchRatingOutcome>;

export const StandardWin: Story = {
  args: {
    headline: 'Rating Update',
    policyLabel: 'standard',
    ratingDelta: 14,
    updatedEloRating: 1514
  }
};

export const ProvisionalLoss: Story = {
  args: {
    headline: 'Provisional Adjustment',
    policyLabel: 'provisional',
    ratingDelta: -10,
    updatedEloRating: 990
  }
};
