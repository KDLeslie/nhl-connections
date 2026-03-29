/* Purpose: Verify UC-13 match powerup tray behavior for selection, target-required discoverability, and activation submit flow. */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MatchPowerupTray } from './MatchPowerupTray';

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
    requiresGraphValidation: false,
    requiresTarget: true,
    timingWindowType: 'default_active_turn' as const
  }
];

describe('MatchPowerupTray', () => {
  it('shows target-required discoverability and sends powerup selection actions', () => {
    const onSelectPowerup = vi.fn();

    render(
      <MatchPowerupTray
        matchStateAllowsPowerups
        onActivate={() => {}}
        onSelectPowerup={onSelectPowerup}
        onSelectTarget={() => {}}
        powerups={basePowerups}
        selectedPowerupId={null}
        selectedTargetParticipantId={null}
        targets={[]}
      />
    );

    fireEvent.click(screen.getByTestId('match-powerup-option-powerup-target-lock'));

    expect(onSelectPowerup).toHaveBeenCalledWith('powerup-target-lock');
    expect(screen.getByText(/target required/i)).toBeInTheDocument();
  });

  it('renders target picker for targeted powerups and enables activation when target is selected', () => {
    const onActivate = vi.fn();
    const onSelectTarget = vi.fn();

    render(
      <MatchPowerupTray
        matchStateAllowsPowerups
        onActivate={onActivate}
        onSelectPowerup={() => {}}
        onSelectTarget={onSelectTarget}
        powerups={basePowerups}
        selectedPowerupId="powerup-target-lock"
        selectedTargetParticipantId={null}
        targets={[{ label: 'Guest One', participantId: 'guest-1' }]}
      />
    );

    expect(screen.getByTestId('powerup-target-picker')).toBeInTheDocument();
    expect(screen.getByTestId('match-powerup-activate')).toBeDisabled();

    fireEvent.change(screen.getByTestId('powerup-target-picker'), {
      target: {
        value: 'guest-1'
      }
    });

    expect(onSelectTarget).toHaveBeenCalledWith('guest-1');
  });

  it('submits activation for an eligible untargeted powerup', () => {
    const onActivate = vi.fn();

    render(
      <MatchPowerupTray
        matchStateAllowsPowerups
        onActivate={onActivate}
        onSelectPowerup={() => {}}
        onSelectTarget={() => {}}
        powerups={basePowerups}
        selectedPowerupId="powerup-momentum"
        selectedTargetParticipantId={null}
        targets={[]}
      />
    );

    fireEvent.click(screen.getByTestId('match-powerup-activate'));

    expect(onActivate).toHaveBeenCalled();
  });

  it('reflects selected powerup state when a different option is chosen', () => {
    function Harness() {
      const [selectedPowerupId, setSelectedPowerupId] = React.useState('powerup-momentum');

      return (
        <MatchPowerupTray
          matchStateAllowsPowerups
          onActivate={() => {}}
          onSelectPowerup={setSelectedPowerupId}
          onSelectTarget={() => {}}
          powerups={basePowerups}
          selectedPowerupId={selectedPowerupId}
          selectedTargetParticipantId={null}
          targets={[]}
        />
      );
    }

    render(<Harness />);

    const momentumOption = screen.getByTestId('match-powerup-option-powerup-momentum');
    const targetLockOption = screen.getByTestId('match-powerup-option-powerup-target-lock');

    expect(momentumOption).toHaveAttribute('aria-pressed', 'true');
    expect(targetLockOption).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('match-powerup-selected-summary')).toHaveTextContent(
      'Selected: Momentum Boost'
    );

    fireEvent.click(targetLockOption);

    expect(momentumOption).toHaveAttribute('aria-pressed', 'false');
    expect(targetLockOption).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('match-powerup-selected-summary')).toHaveTextContent(
      'Selected: Target Lock'
    );
  });
});
