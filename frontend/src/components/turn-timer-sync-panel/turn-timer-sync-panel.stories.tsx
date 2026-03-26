/* Purpose: Document the UC-42 turn/timer sync panel for synchronized, resyncing, and sync-lost states. */
import type { Meta, StoryObj } from '@storybook/react';
import { TurnTimerSyncPanel } from './turn-timer-sync-panel';

const meta: Meta<typeof TurnTimerSyncPanel> = {
  component: TurnTimerSyncPanel,
  title: 'Synchronization/TurnTimerSyncPanel'
};

export default meta;
type Story = StoryObj<typeof TurnTimerSyncPanel>;

export const InSync: Story = {
  args: {
    state: {
      connectionState: 'connected',
      syncState: 'in_sync',
      timerRemainingMs: 16000,
      turnOwnerId: 'player-1'
    }
  }
};

export const Resyncing: Story = {
  args: {
    state: {
      connectionState: 'reconnecting',
      syncState: 'resyncing',
      timerRemainingMs: 9000,
      turnOwnerId: 'player-2'
    }
  }
};

export const SyncLost: Story = {
  args: {
    state: {
      connectionState: 'disconnected',
      syncState: 'disconnected_sync_lost',
      timerRemainingMs: 0,
      turnOwnerId: null
    }
  }
};
