/* Purpose: Document retryable and access-denied participant-rating notice copy for roster and participant-panel reviews. */
import type { Meta, StoryObj } from '@storybook/react';
import { ParticipantRatingStatusNotice } from './ParticipantRatingStatusNotice';

const meta = {
  component: ParticipantRatingStatusNotice,
  title: 'MatchRoster/ParticipantRatingStatusNotice'
} satisfies Meta<typeof ParticipantRatingStatusNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PartialSuccessRetry: Story = {
  args: {
    manualRetryAvailable: true,
    message: 'Some participant ratings are temporarily unavailable. We will keep retrying.',
    nextAutoRetrySeconds: 5,
    panelState: 'partial_success'
  }
};

export const TemporaryUnavailable: Story = {
  args: {
    manualRetryAvailable: true,
    message: 'Participant ratings are temporarily unavailable. We will keep retrying.',
    nextAutoRetrySeconds: 15,
    panelState: 'temporary_unavailable'
  }
};

export const AccessDenied: Story = {
  args: {
    message: 'Participant ratings are unavailable for this match view.',
    panelState: 'access_denied'
  }
};
