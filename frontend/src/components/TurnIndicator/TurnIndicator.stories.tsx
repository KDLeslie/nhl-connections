/* Purpose: Showcase UC-08 turn-indicator baseline, paused, and recovery states for Storybook UX validation. */
import type { Meta, StoryObj } from '@storybook/react';
import { TurnIndicator } from './TurnIndicator';

const baseState = {
  activePlayerAvatar: null,
  activePlayerId: '8478402',
  activePlayerName: 'Connor McDavid',
  isPaused: false,
  isSpectator: false,
  matchId: 'match-story',
  participants: [],
  remainingMs: 17_400,
  resyncState: 'idle' as const,
  serverTimestamp: '2026-03-20T18:00:12.600Z',
  turnId: 'turn-4'
};

const meta = {
  component: TurnIndicator,
  title: 'Turn/TurnIndicator'
} satisfies Meta<typeof TurnIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveTurn: Story = {
  args: {
    state: baseState
  }
};

export const PausedTurn: Story = {
  args: {
    state: {
      ...baseState,
      isPaused: true,
      statusMessage: 'Waiting for the active player to reconnect.'
    }
  }
};

export const ResyncFailed: Story = {
  args: {
    state: {
      ...baseState,
      errorMessage: 'Snapshot refresh failed.',
      resyncState: 'failed'
    }
  }
};
