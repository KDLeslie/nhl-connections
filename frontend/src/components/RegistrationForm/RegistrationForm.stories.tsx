/* Purpose: Document the registration form states required by the optional account flow. */
import type { Meta, StoryObj } from '@storybook/react';
import React from 'react';
import { RegistrationForm } from './RegistrationForm';

const meta = {
  component: RegistrationForm,
  title: 'Registration/RegistrationForm'
} satisfies Meta<typeof RegistrationForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    onSubmit: async () => undefined
  }
};

export const WithErrors: Story = {
  args: {
    fieldErrors: [
      {
        field: 'email',
        message: 'Email is already in use.',
        reason: 'duplicate_email'
      }
    ],
    onSubmit: async () => undefined,
    submissionError: 'Please review the form and try again.'
  }
};
