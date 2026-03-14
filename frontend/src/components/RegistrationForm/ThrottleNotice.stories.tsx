/* Purpose: Document the cooldown notice shown when registration throttling activates. */
import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { ThrottleNotice } from './ThrottleNotice';

const meta = {
  component: ThrottleNotice,
  title: 'Registration/ThrottleNotice'
} satisfies Meta<typeof ThrottleNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    retryAfterHuman: 'Try again in 15 minutes 0 seconds.',
    retryAfterSeconds: 900
  }
};
