/* Purpose: Showcase UC-08 participant highlighting, spectator badges, and disconnect badges in Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { ParticipantList } from './ParticipantList';

const meta = {
  component: ParticipantList,
  title: 'Turn/ParticipantList'
} satisfies Meta<typeof ParticipantList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveParticipant: Story = {
  args: {
    participants: [
      {
        isCurrentTurn: true,
        participantId: 'participant-1',
        playerLabel: 'Home Submitter',
        role: 'registered_user'
      },
      {
        isCurrentTurn: false,
        participantId: 'participant-2',
        playerLabel: 'Away Opponent',
        role: 'registered_user'
      }
    ]
  }
};

export const SpectatorAndDisconnected: Story = {
  args: {
    participants: [
      {
        connectionStatus: 'disconnected',
        isCurrentTurn: false,
        participantId: 'participant-spectator',
        playerLabel: 'Spectator User',
        role: 'spectator'
      }
    ]
  }
};
