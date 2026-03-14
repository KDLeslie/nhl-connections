/* Purpose: Document the base and error states for the login form component. */
import type { Meta, StoryObj } from '@storybook/react';
import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  title: 'Auth/LoginForm'
} satisfies Meta<typeof LoginForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    onSubmit: async () => undefined
  }
};

export const WithError: Story = {
  args: {
    onSubmit: async () => undefined,
    submissionError: 'The email or password is incorrect.'
  }
};
