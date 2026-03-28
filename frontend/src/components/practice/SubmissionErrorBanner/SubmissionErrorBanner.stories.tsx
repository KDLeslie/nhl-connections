/* Purpose: Document the structured single-player practice rejection banner variants. */
import type { Meta, StoryObj } from '@storybook/react';
import { SubmissionErrorBanner } from './SubmissionErrorBanner';

const meta = {
  component: SubmissionErrorBanner,
  title: 'Practice/SubmissionErrorBanner'
} satisfies Meta<typeof SubmissionErrorBanner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InvalidPlayer: Story = {
  args: {
    error: {
      kind: 'rejected',
      message: 'That player could not be recognized as an NHL player.',
      nextStep: 'submit_recognized_player',
      progressUnchanged: true,
      reasonCategory: 'invalid_player',
      stateChanged: false,
      submissionOutcome: 'rejected_invalid_player'
    }
  }
};

export const DependencyUnavailable: Story = {
  args: {
    error: {
      kind: 'rejected',
      message: 'Validation is temporarily unavailable. Please retry the same submission.',
      nextStep: 'retry_submission',
      progressUnchanged: true,
      reasonCategory: 'dependency_unavailable',
      stateChanged: false,
      submissionOutcome: 'rejected_dependency_unavailable'
    }
  }
};
