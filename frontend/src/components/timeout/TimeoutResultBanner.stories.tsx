/* Purpose: Showcase UC-10 timeout elimination and match-end messaging states in Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { TimeoutResultBanner } from './TimeoutResultBanner';

const meta = {
  component: TimeoutResultBanner,
  title: 'Timeout/TimeoutResultBanner'
} satisfies Meta<typeof TimeoutResultBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EliminatedParticipant: Story = {
  args: {
    currentParticipantId: 'participant-1',
    timeoutResult: {
      matchId: 'match-10',
      outcome: 'eliminated',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-03-24T00:00:02.000Z',
      winnerParticipantId: null
    }
  }
};

export const MatchEndedWinner: Story = {
  args: {
    currentParticipantId: 'participant-2',
    timeoutResult: {
      matchId: 'match-10',
      outcome: 'match_ended',
      participantId: 'participant-1',
      reason: 'timeout',
      resolvedAt: '2026-03-24T00:00:02.000Z',
      winnerParticipantId: 'participant-2'
    }
  }
};
