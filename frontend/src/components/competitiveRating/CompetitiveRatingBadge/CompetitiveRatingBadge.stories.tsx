/* Purpose: Document available-state competitive-rating badge variants for Storybook review. */
import type { Meta, StoryObj } from '@storybook/react';
import { CompetitiveRatingBadge } from './CompetitiveRatingBadge';

const meta = {
  component: CompetitiveRatingBadge,
  title: 'CompetitiveRating/CompetitiveRatingBadge'
} satisfies Meta<typeof CompetitiveRatingBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ReturningPlayer: Story = {
  args: {
    context: 'ranked_queue',
    eloRating: 1375,
    initializedAt: '2026-03-16T00:00:00.000Z',
    mode: 'existing_rating'
  }
};

export const FirstTimeBaseline: Story = {
  args: {
    context: 'competitive_profile',
    eloRating: 1000,
    initializedAt: '2026-03-16T00:00:00.000Z',
    mode: 'baseline_created'
  }
};
