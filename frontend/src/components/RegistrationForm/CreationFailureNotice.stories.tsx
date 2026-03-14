/* Purpose: Document the retryable error notice shown when account creation fails. */
import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { CreationFailureNotice } from './CreationFailureNotice';

const meta = {
  component: CreationFailureNotice,
  title: 'Registration/CreationFailureNotice'
} satisfies Meta<typeof CreationFailureNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {}
};

export const CustomMessage: Story = {
  args: {
    message: 'Please retry once the database becomes available.'
  }
};
