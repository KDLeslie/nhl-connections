/* Purpose: Document the UC-40 live-match panel states for Storybook review. */
import type { Meta, StoryObj } from '@storybook/react';
import { LiveMatchView } from './liveMatchView';

const meta = {
  component: LiveMatchView,
  title: 'Realtime/LiveMatchView'
} satisfies Meta<typeof LiveMatchView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Connected: Story = {
  args: {
    matchId: 'match-story',
    phase: 'active_play',
    stateVersion: 4,
    timerRemainingMs: 6500,
    turnOwnerLabel: 'Player Host'
  }
};

export const Paused: Story = {
  args: {
    isLive: false,
    matchId: 'match-story',
    phase: 'recovering',
    stateVersion: 4,
    timerRemainingMs: 6500,
    turnOwnerLabel: 'Player Host'
  }
};
