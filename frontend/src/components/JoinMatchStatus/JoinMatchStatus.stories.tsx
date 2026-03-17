/* Purpose: Document JoinMatchStatus visual states for UC-05 success and rejection feedback in Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { JoinMatchStatus } from './JoinMatchStatus';

const meta: Meta<typeof JoinMatchStatus> = {
  component: JoinMatchStatus,
  title: 'JoinMatch/JoinMatchStatus'
};

export default meta;
type Story = StoryObj<typeof JoinMatchStatus>;

export const Idle: Story = {
  args: {
    result: null
  }
};

export const Accepted: Story = {
  args: {
    result: {
      matchId: 'PUBLIC-123',
      matchStatus: 'forming',
      playerSlotId: 'participant-1',
      realtimeEndpoint: '/realtime/matches',
      sessionType: 'registered',
      status: 'accepted'
    }
  }
};

export const Rejected: Story = {
  args: {
    result: {
      message: 'The selected lobby is full.',
      options: ['join_another_match', 'return_to_menu'],
      reason: 'lobby_full',
      status: 'rejected'
    }
  }
};
