/* Purpose: Document UC-12 powerup option-card states for available, selected, mode-ineligible, and locked interactions. */
import type { Meta, StoryObj } from '@storybook/react';
import { createPrematchOptionMock } from '../../../../tests/prematchPowerupLoadoutMocks';
import { PowerupOptionCard } from './PowerupOptionCard';

const meta: Meta<typeof PowerupOptionCard> = {
  component: PowerupOptionCard,
  title: 'Lobby/PowerupOptionCard'
};

export default meta;
type Story = StoryObj<typeof PowerupOptionCard>;

export const Available: Story = {
  args: {
    isSelected: false,
    onToggle: () => {},
    option: createPrematchOptionMock()
  }
};

export const Selected: Story = {
  args: {
    isSelected: true,
    onToggle: () => {},
    option: createPrematchOptionMock({
      displayName: 'Shield',
      powerupId: 'powerup-shield'
    })
  }
};

export const ModeIneligible: Story = {
  args: {
    isSelected: false,
    onToggle: () => {},
    option: createPrematchOptionMock({
      availabilityState: 'mode_ineligible',
      displayName: 'Time Warp',
      powerupId: 'powerup-time-warp',
      selectable: false,
      unavailabilityReason: 'Time Warp is unavailable in ranked head-to-head mode.'
    })
  }
};

export const LockedState: Story = {
  args: {
    disabled: true,
    isSelected: false,
    onToggle: () => {},
    option: createPrematchOptionMock()
  }
};
