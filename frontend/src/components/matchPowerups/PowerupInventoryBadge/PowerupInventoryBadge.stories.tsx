/* Purpose: Document PowerupInventoryBadge consumed and exhausted visual states. */
import type { Meta, StoryObj } from '@storybook/react';
import { PowerupInventoryBadge } from './PowerupInventoryBadge';

const meta: Meta<typeof PowerupInventoryBadge> = {
  component: PowerupInventoryBadge,
  title: 'Match Powerups/PowerupInventoryBadge'
};

export default meta;

type Story = StoryObj<typeof PowerupInventoryBadge>;

export const AvailableAfterUse: Story = {
  args: {
    lastOutcome: 'consumed',
    powerupLabel: 'Momentum Boost',
    remainingUses: 2
  }
};

export const Exhausted: Story = {
  args: {
    lastOutcome: 'consumed',
    powerupLabel: 'Momentum Boost',
    remainingUses: 0
  }
};
