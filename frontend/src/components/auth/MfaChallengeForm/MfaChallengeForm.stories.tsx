/* Purpose: Document the base and retry states for the MFA challenge form. */
import type { Meta, StoryObj } from '@storybook/react';
import { MfaChallengeForm } from './MfaChallengeForm';

const meta = {
  component: MfaChallengeForm,
  title: 'Auth/MfaChallengeForm'
} satisfies Meta<typeof MfaChallengeForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    onSubmit: async () => undefined
  }
};

export const WithError: Story = {
  args: {
    errorMessage: 'The one-time code is invalid.',
    onSubmit: async () => undefined
  }
};
