/* Purpose: Showcase the UC-45 unavailable guidance banner states. */
import type { Meta, StoryObj } from '@storybook/react';
import { UnavailableGuidanceBanner } from './UnavailableGuidanceBanner';

const meta: Meta<typeof UnavailableGuidanceBanner> = {
  title: 'Submission/UnavailableGuidanceBanner',
  component: UnavailableGuidanceBanner
};

export default meta;

type Story = StoryObj<typeof UnavailableGuidanceBanner>;

export const Default: Story = {
  args: {
    guidance: {
      nextStepText: 'Retry this submission now.',
      reasonText: 'Duplicate checking is temporarily unavailable.',
      stateExpectationText: 'Match progress is unchanged.'
    }
  }
};
