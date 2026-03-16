/* Purpose: Document the UC-21 friend request inbox component with pending incoming and outgoing entries. */
import type { Meta, StoryObj } from '@storybook/react';
import { FriendRequests } from './FriendRequests';

const meta = {
  component: FriendRequests,
  title: 'Friends/FriendRequests'
} satisfies Meta<typeof FriendRequests>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    incomingRequests: [
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        requestId: 'incoming-1',
        requesterUserId: 'account-requester',
        status: 'pending',
        username: 'incoming_friend'
      }
    ],
    outgoingRequests: [
      {
        expiresAt: '2026-03-22T20:00:00.000Z',
        recipientUserId: 'account-recipient',
        requestId: 'outgoing-1',
        status: 'pending',
        username: 'outgoing_friend'
      }
    ]
  }
};

