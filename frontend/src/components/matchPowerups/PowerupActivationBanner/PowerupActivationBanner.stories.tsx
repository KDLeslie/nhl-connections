/* Purpose: Document UC-13 activation banner visual states for accepted, rejected, and resync messaging. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupActivationBanner } from './PowerupActivationBanner';

const meta: Meta<typeof PowerupActivationBanner> = {
  component: PowerupActivationBanner,
  title: 'Match Powerups/PowerupActivationBanner'
};

export default meta;

type Story = StoryObj<typeof PowerupActivationBanner>;

export const Accepted: Story = {
  args: {
    banner: {
      message: 'Powerup activated successfully.',
      tone: 'success'
    }
  }
};

export const Rejected: Story = {
  args: {
    banner: {
      message: 'That powerup cannot be used right now.',
      tone: 'error'
    }
  }
};

export const Resynced: Story = {
  args: {
    banner: {
      message: 'Reconnected and synchronized to the latest authoritative state.',
      tone: 'info'
    }
  }
};
