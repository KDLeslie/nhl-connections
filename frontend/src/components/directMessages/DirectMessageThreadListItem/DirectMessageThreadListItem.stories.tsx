/* Purpose: Document the UC-24 thread list item for visible and hidden conversation states. */
import type { Meta, StoryObj } from '@storybook/react';
import { DirectMessageThreadListItem } from './DirectMessageThreadListItem';

const meta = {
  component: DirectMessageThreadListItem,
  title: 'DirectMessages/ThreadListItem'
} satisfies Meta<typeof DirectMessageThreadListItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Visible: Story = {
  args: {
    friendName: 'Casey',
    lastMessagePreview: 'Meet in the lobby?',
    statusLabel: 'Online now.'
  }
};

export const Hidden: Story = {
  args: {
    friendName: 'Morgan',
    isHidden: true
  }
};

