/* Purpose: Document TurnSubmissionPanel idle, rejected, and ambiguous interaction states in Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { TurnSubmissionPanel } from './TurnSubmissionPanel';

const meta = {
  component: TurnSubmissionPanel,
  title: 'Gameplay/TurnSubmissionPanel'
} satisfies Meta<typeof TurnSubmissionPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    initialTurnId: 'turn-1',
    matchId: 'match-storybook',
    sessionContext: {
      participantId: 'participant-storybook',
      playerType: 'registered_user',
      sessionId: 'session-storybook'
    }
  }
};
