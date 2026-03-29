/* Purpose: Document PowerupRecoveryBanner rollback messaging state. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupRecoveryBanner } from './PowerupRecoveryBanner';

const meta: Meta<typeof PowerupRecoveryBanner> = {
  component: PowerupRecoveryBanner,
  title: 'Match Powerups/PowerupRecoveryBanner'
};

export default meta;

type Story = StoryObj<typeof PowerupRecoveryBanner>;

export const Hidden: Story = {
  args: {
    message: null
  }
};

export const RollbackVisible: Story = {
  args: {
    message: 'Powerup effect was rolled back after finalization failure.'
  }
};
