/* Purpose: Document the UC-42 connection status banner across reconnecting and disconnected sync-loss states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ConnectionStatusBanner } from './connection-status-banner';

const meta: Meta<typeof ConnectionStatusBanner> = {
  component: ConnectionStatusBanner,
  title: 'Synchronization/ConnectionStatusBanner'
};

export default meta;
type Story = StoryObj<typeof ConnectionStatusBanner>;

export const Reconnecting: Story = {
  args: {
    connectionState: 'reconnecting',
    syncStateReason: 'network_interruption'
  }
};

export const SyncLost: Story = {
  args: {
    connectionState: 'disconnected',
    requiredAction: 'wait_for_reconnect_or_rejoin',
    syncStateReason: 'reconnect_window_expired'
  }
};
