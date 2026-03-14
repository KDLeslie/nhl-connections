/* Purpose: Document the profile retry notice shown for partial or failed profile loads. */
import type { Meta, StoryObj } from '@storybook/react';
import { ProfileRetryNotice } from './ProfileRetryNotice';

const meta = {
  component: ProfileRetryNotice,
  title: 'Auth/ProfileRetryNotice'
} satisfies Meta<typeof ProfileRetryNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    message: 'Profile data is incomplete. Retry when full profile availability is restored.',
    missingRequiredGroups: ['progress']
  }
};
