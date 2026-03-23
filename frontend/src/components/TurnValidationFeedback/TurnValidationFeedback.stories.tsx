/* Purpose: Showcase UC-07 turn validation feedback states for Storybook documentation and review. */
import type { Meta, StoryObj } from '@storybook/react';
import { TurnValidationFeedback } from './TurnValidationFeedback';

const meta = {
  component: TurnValidationFeedback,
  title: 'Turn/TurnValidationFeedback'
} satisfies Meta<typeof TurnValidationFeedback>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Validating: Story = {
  args: {
    status: 'validating'
  }
};

export const Rejected: Story = {
  args: {
    message: 'Invalid teammate for the current chain end.',
    status: 'rejected'
  }
};

export const RepeatedWarning: Story = {
  args: {
    message: 'Invalid teammate for the current chain end.',
    status: 'rejected',
    warningType: 'repeat_invalid_guess'
  }
};

export const Accepted: Story = {
  args: {
    status: 'accepted'
  }
};
