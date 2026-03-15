/* Purpose: Document the private-lobby create form for default and validation-error states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PrivateLobbyCreateForm } from './PrivateLobbyCreateForm';

const meta = {
  args: {
    onSubmit: async () => undefined
  },
  component: PrivateLobbyCreateForm,
  title: 'Private Lobby/Create Form'
} satisfies Meta<typeof PrivateLobbyCreateForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ValidationError: Story = {
  args: {
    errorMessage: 'Maximum players must stay between 2 and 4.'
  }
};
