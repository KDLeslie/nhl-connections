/* Purpose: Document the UC-42 desync warning panel in idle and visible warning states. */
import type { Meta, StoryObj } from '@storybook/react';
import { DesyncWarningPanel } from './desync-warning-panel';

const meta: Meta<typeof DesyncWarningPanel> = {
  component: DesyncWarningPanel,
  title: 'Synchronization/DesyncWarningPanel'
};

export default meta;
type Story = StoryObj<typeof DesyncWarningPanel>;

export const Hidden: Story = {
  args: {
    warning: null
  }
};

export const Visible: Story = {
  args: {
    persistentDesyncThresholdMs: 3000,
    warning: 'Stale synchronization update ignored.'
  }
};
