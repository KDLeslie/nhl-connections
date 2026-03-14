/* Purpose: Document the register page entry point for the optional-account experience. */
import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { RegisterPage } from './RegisterPage';

const meta = {
  component: RegisterPage,
  title: 'Registration/RegisterPage'
} satisfies Meta<typeof RegisterPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    submitRegistration: async () => ({
      accountId: 'storybook-account',
      idempotentReplay: false,
      kind: 'success',
      matchHistoryEnabled: true,
      message: 'Your player account has been created successfully.',
      role: 'registered_user',
      status: 'active'
    })
  }
};
