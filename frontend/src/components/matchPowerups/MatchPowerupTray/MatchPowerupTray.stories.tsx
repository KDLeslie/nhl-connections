/* Purpose: Document UC-13 tray states for usable, targeted, and unavailable activation scenarios. */
import type { Meta, StoryObj } from '@storybook/react';
import { MatchPowerupTray } from './MatchPowerupTray';

const meta: Meta<typeof MatchPowerupTray> = {
  component: MatchPowerupTray,
  title: 'Match Powerups/MatchPowerupTray'
};

export default meta;

type Story = StoryObj<typeof MatchPowerupTray>;

const basePowerups = [
  {
    availabilityState: 'usable' as const,
    displayName: 'Momentum Boost',
    powerupId: 'powerup-momentum',
    remainingUses: 1,
    requiresGraphValidation: false,
    requiresTarget: false,
    timingWindowType: 'default_active_turn' as const
  },
  {
    availabilityState: 'usable' as const,
    displayName: 'Target Lock',
    powerupId: 'powerup-target-lock',
    remainingUses: 1,
    requiresGraphValidation: true,
    requiresTarget: true,
    timingWindowType: 'default_active_turn' as const
  }
];

export const UsableUntargeted: Story = {
  args: {
    matchStateAllowsPowerups: true,
    onActivate: () => {},
    onSelectPowerup: () => {},
    onSelectTarget: () => {},
    powerups: basePowerups,
    selectedPowerupId: 'powerup-momentum',
    selectedTargetParticipantId: null,
    targets: []
  }
};

export const TargetedSelection: Story = {
  args: {
    ...UsableUntargeted.args,
    selectedPowerupId: 'powerup-target-lock',
    targets: [
      { label: 'Guest One', participantId: 'guest-1' },
      { label: 'Guest Two', participantId: 'guest-2' }
    ]
  }
};

export const MatchStateBlocked: Story = {
  args: {
    ...UsableUntargeted.args,
    matchStateAllowsPowerups: false
  }
};
