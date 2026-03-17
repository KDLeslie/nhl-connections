/* Purpose: Document temporary-unavailable and account-required warning-state UI variants. */
import type { Meta, StoryObj } from '@storybook/react';
import { CompetitiveRatingWarning } from './CompetitiveRatingWarning';

const meta = {
  component: CompetitiveRatingWarning,
  title: 'CompetitiveRating/CompetitiveRatingWarning'
} satisfies Meta<typeof CompetitiveRatingWarning>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TemporaryUnavailableBlocked: Story = {
  args: {
    code: 'temporary_unavailable',
    message: 'Competitive rating is temporarily unavailable while storage recovers.',
    rankedEntryBlocked: true
  }
};

export const AccountRequired: Story = {
  args: {
    code: 'account_required',
    message: 'Create an account to unlock persistent ranked tracking.',
    rankedEntryBlocked: false
  }
};
