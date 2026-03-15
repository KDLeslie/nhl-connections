/* Purpose: Document the private-lobby participants roster for active and removal-in-progress states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PrivateLobbyParticipants } from './PrivateLobbyParticipants';

const participants = [
  {
    joinedAt: '2026-03-15T18:00:00.000Z',
    participantId: 'participant-host',
    playerLabel: 'Host',
    removedAt: null,
    role: 'host' as const
  },
  {
    joinedAt: '2026-03-15T18:01:00.000Z',
    participantId: 'participant-friend',
    playerLabel: 'Friend',
    removedAt: null,
    role: 'invited' as const
  },
  {
    joinedAt: '2026-03-15T18:02:00.000Z',
    participantId: 'participant-benched',
    playerLabel: 'Benched Player',
    removedAt: '2026-03-15T18:04:00.000Z',
    role: 'invited' as const
  }
];

const meta = {
  args: {
    hostParticipantId: 'participant-host',
    onRemoveParticipant: async () => undefined,
    participants
  },
  component: PrivateLobbyParticipants,
  title: 'Private Lobby/Participants'
} satisfies Meta<typeof PrivateLobbyParticipants>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const RemovingInvitee: Story = {
  args: {
    removingParticipantId: 'participant-friend'
  }
};
