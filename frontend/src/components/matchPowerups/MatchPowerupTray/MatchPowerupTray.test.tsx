/* Purpose: Verify UC-13 match powerup tray behavior for direct-click activation and target-required flows. */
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

  it('renders target picker for targeted powerups and activates when target is selected', () => {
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

    fireEvent.change(screen.getByTestId('powerup-target-picker'), {
      target: {
        value: 'guest-1'
      }
    });

    expect(onSelectTarget).toHaveBeenCalledWith('guest-1');
    expect(onActivate).toHaveBeenCalled();
  });

  it('activates an eligible untargeted powerup on click', () => {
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

    fireEvent.click(screen.getByTestId('match-powerup-option-powerup-momentum'));

    expect(onActivate).toHaveBeenCalled();
  });

  it('opens centered block modal and activates only after confirm', () => {
    const onActivate = vi.fn();
    const onSelectTarget = vi.fn();

    function Harness() {
      const [selectedTargetParticipantId, setSelectedTargetParticipantId] = React.useState('team:');

      return (
        <MatchPowerupTray
          blockTargetOptions={{
            team: ['Edmonton Oilers', 'Prince Albert Raiders'],
            year: ['2026', '2025', '2014']
          }}
          matchStateAllowsPowerups
          onActivate={onActivate}
          onSelectPowerup={() => {}}
          onSelectTarget={(value) => {
            onSelectTarget(value);
            setSelectedTargetParticipantId(value);
          }}
          powerups={[
            {
              availabilityState: 'usable',
              displayName: 'Block',
              powerupId: 'block',
              remainingUses: 1,
              requiresGraphValidation: false,
              requiresTarget: true,
              timingWindowType: 'custom_powerup_window'
            }
          ]}
          selectedPowerupId="block"
          selectedTargetParticipantId={selectedTargetParticipantId}
          targets={[]}
        />
      );
    }

    render(<Harness />);

    fireEvent.click(screen.getByTestId('match-powerup-option-block'));

    expect(screen.getByTestId('match-powerup-block-modal')).toBeInTheDocument();
    expect(screen.getByTestId('match-powerup-block-target')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('match-powerup-block-criterion'), {
      target: {
        value: 'year'
      }
    });
    fireEvent.change(screen.getByTestId('match-powerup-block-value'), {
      target: {
        value: '202'
      }
    });
    expect(onSelectTarget).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('2025'));
    fireEvent.click(screen.getByTestId('match-powerup-block-confirm'));

    expect(onSelectTarget).toHaveBeenNthCalledWith(1, 'year:2025');
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('match-powerup-block-modal')).not.toBeInTheDocument();
  });

  it('shows helper copy when verified block options are unavailable', () => {
    render(
      <MatchPowerupTray
        blockTargetOptions={{
          team: [],
          year: []
        }}
        matchStateAllowsPowerups
        onActivate={() => {}}
        onSelectPowerup={() => {}}
        onSelectTarget={() => {}}
        powerups={[
          {
            availabilityState: 'usable',
            displayName: 'Block',
            powerupId: 'block',
            remainingUses: 1,
            requiresGraphValidation: false,
            requiresTarget: true,
            timingWindowType: 'custom_powerup_window'
          }
        ]}
        selectedPowerupId="block"
        selectedTargetParticipantId={null}
        targets={[]}
      />
    );

    fireEvent.click(screen.getByTestId('match-powerup-option-block'));

    expect(screen.getByTestId('match-powerup-block-helper')).toHaveTextContent(
      /verified team data is unavailable/i
    );
    expect(screen.getByTestId('match-powerup-block-value')).toBeDisabled();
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
