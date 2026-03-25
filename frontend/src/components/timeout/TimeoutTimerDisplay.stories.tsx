/* Purpose: Showcase UC-10 timer countdown and resync feedback states for timeout-sensitive turns. */
import type { Meta, StoryObj } from '@storybook/react';
import { TimeoutTimerDisplay } from './TimeoutTimerDisplay';

const meta = {
  component: TimeoutTimerDisplay,
  title: 'Timeout/TimeoutTimerDisplay'
} satisfies Meta<typeof TimeoutTimerDisplay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ActiveTimer: Story = {
  args: {
    expiresAt: '2026-03-24T00:00:10.000Z',
    remainingMs: 4300,
    resyncState: 'idle'
  }
};

export const ResyncingTimer: Story = {
  args: {
    expiresAt: '2026-03-24T00:00:10.000Z',
    remainingMs: 1500,
    resyncState: 'resyncing',
    statusMessage: 'Resyncing timer with authoritative server state...'
  }
};

export const FailedResync: Story = {
  args: {
    expiresAt: '2026-03-24T00:00:10.000Z',
    remainingMs: 0,
    resyncState: 'failed',
    statusMessage: 'Unable to resync timer right now.'
  }
};
