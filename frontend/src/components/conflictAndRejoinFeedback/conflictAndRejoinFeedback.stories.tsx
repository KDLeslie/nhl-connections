/* Purpose: Document UC-40 conflict and rejoin feedback states for Storybook. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConflictAndRejoinFeedback } from './conflictAndRejoinFeedback';

const meta = {
  component: ConflictAndRejoinFeedback,
  title: 'Realtime/ConflictAndRejoinFeedback'
} satisfies Meta<typeof ConflictAndRejoinFeedback>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConflictPendingRejoin: Story = {
  args: {
    canRejoin: true,
    conflictMessage: 'Opponent moved first.',
    timerLossApplied: false
  }
};

export const TimerLossFinalized: Story = {
  args: {
    canRejoin: false,
    conflictMessage: null,
    timerLossApplied: true
  }
};
