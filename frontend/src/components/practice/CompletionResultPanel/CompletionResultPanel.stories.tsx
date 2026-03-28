/* Purpose: Document the UC-30 completion metrics panel in solved and replay-ready states. */
import type { Meta, StoryObj } from '@storybook/react';
import { CompletionResultPanel } from './CompletionResultPanel';

const meta = {
  component: CompletionResultPanel,
  title: 'Practice/CompletionResultPanel'
} satisfies Meta<typeof CompletionResultPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Solved: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 2,
      stepCount: 3
    },
    endPlayer: {
      displayName: 'Nathan MacKinnon',
      playerId: '8477492'
    }
  }
};

export const ReplayReady: Story = {
  args: {
    completionResult: {
      completedAt: '2026-03-27T12:05:00.000Z',
      shortestPathLength: 4,
      stepCount: 5
    },
    endPlayer: {
      displayName: 'Cale Makar',
      playerId: '8480069'
    },
    onStartNewChallenge: () => {}
  }
};
