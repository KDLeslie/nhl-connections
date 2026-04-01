/* Purpose: Document pending and adjudication rating status UI for UC-26. */
import type { Meta, StoryObj } from '@storybook/react';
import { RatingPendingStatus } from './RatingPendingStatus';

const meta: Meta<typeof RatingPendingStatus> = {
  component: RatingPendingStatus,
  title: 'CompetitiveRating/RatingPendingStatus'
};

export default meta;

type Story = StoryObj<typeof RatingPendingStatus>;

export const Pending: Story = {
  args: {
    message: 'Rating update pending.',
    status: 'pending'
  }
};

export const UnderReview: Story = {
  args: {
    message: 'This match result is under review.',
    status: 'under_adjudication'
  }
};
