/* Purpose: Document the UC-21 friends list component with mixed online and offline presence states. */
import type { Meta, StoryObj } from '@storybook/react';
import { FriendsList } from './FriendsList';

const meta = {
  component: FriendsList,
  title: 'Friends/FriendsList'
} satisfies Meta<typeof FriendsList>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    friends: [
      {
        activity: 'In a private lobby',
        isOnline: true,
        lastSeenAt: '2026-03-15T20:00:00.000Z',
        userId: 'friend-online',
        username: 'online_friend'
      },
      {
        activity: null,
        isOnline: false,
        lastSeenAt: null,
        userId: 'friend-offline',
        username: 'offline_friend'
      }
    ]
  }
};

