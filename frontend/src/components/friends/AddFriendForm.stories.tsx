/* Purpose: Document the UC-21 add-friend form with example search results. */
import type { Meta, StoryObj } from '@storybook/react';
import { AddFriendForm } from './AddFriendForm';

const meta = {
  component: AddFriendForm,
  title: 'Friends/AddFriendForm'
} satisfies Meta<typeof AddFriendForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithResults: Story = {
  args: {
    results: [
      {
        userId: 'candidate-1',
        username: 'search_candidate'
      }
    ]
  }
};

