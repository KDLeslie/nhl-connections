/* Purpose: Render UC-13 in-match powerup selection, targeting, and activation controls for active participants. */
import React from 'react';
import type { MatchPowerupOption } from '../../../services/matchPowerupTypes';
import { PowerupTargetPicker, type PowerupTargetOption } from '../PowerupTargetPicker/PowerupTargetPicker';

export interface MatchPowerupTrayProps {
  activationInFlight?: boolean;
  matchStateAllowsPowerups: boolean;
  onActivate: () => void;
  onSelectPowerup: (powerupId: string) => void;
  onSelectTarget: (participantId: string) => void;
  powerups: MatchPowerupOption[];
  selectedPowerupId: string | null;
  selectedTargetParticipantId: string | null;
  targets: PowerupTargetOption[];
}

function formatAvailabilityLabel(option: MatchPowerupOption) {
  if (option.availabilityState === 'usable') {
    return 'Usable now';
  }

  if (option.availabilityState === 'no_uses_remaining') {
    return 'No uses remaining';
  }

  if (option.availabilityState === 'timing_blocked') {
    return 'Outside timing window';
  }

  return 'Unavailable in current match state';
}

/**
 * Render the player-facing powerup tray for in-match activation attempts.
 */
export function MatchPowerupTray({
  activationInFlight = false,
  matchStateAllowsPowerups,
  onActivate,
  onSelectPowerup,
  onSelectTarget,
  powerups,
  selectedPowerupId,
  selectedTargetParticipantId,
  targets
}: MatchPowerupTrayProps) {
  const selectedPowerup = powerups.find((powerup) => powerup.powerupId === selectedPowerupId) ?? null;
  const activationBlocked =
    !matchStateAllowsPowerups ||
    !selectedPowerup ||
    selectedPowerup.availabilityState !== 'usable' ||
    activationInFlight ||
    (selectedPowerup.requiresTarget && !selectedTargetParticipantId);

  return (
    <section className="match-powerup-tray" data-testid="match-powerup-tray">
      <h3>In-Match Powerups</h3>
      <p>Select a usable powerup and activate it during an allowed timing window.</p>
      <p className="match-powerup-tray__selected-summary" data-testid="match-powerup-selected-summary">
        {selectedPowerup ? `Selected: ${selectedPowerup.displayName}` : 'Selected: none'}
      </p>
      <ul className="match-powerup-tray__list">
        {powerups.map((powerup) => (
          <li className="match-powerup-tray__item" key={powerup.powerupId}>
            <button
              aria-pressed={selectedPowerupId === powerup.powerupId}
              className="match-powerup-tray__option"
              data-testid={`match-powerup-option-${powerup.powerupId}`}
              disabled={activationInFlight}
              onClick={() => onSelectPowerup(powerup.powerupId)}
              type="button"
            >
              {powerup.displayName}
            </button>
            <p className="match-powerup-tray__option-meta">{`Uses: ${
              powerup.remainingUses
            } | ${formatAvailabilityLabel(powerup)}${
              powerup.requiresTarget ? ' | Target required' : ''
            }${powerup.requiresGraphValidation ? ' | Graph validated' : ''}`}</p>
          </li>
        ))}
      </ul>

      {selectedPowerup?.requiresTarget ? (
        <PowerupTargetPicker
          disabled={activationInFlight}
          onSelectTarget={onSelectTarget}
          selectedTargetParticipantId={selectedTargetParticipantId}
          targets={targets}
        />
      ) : null}

      <button
        data-testid="match-powerup-activate"
        disabled={activationBlocked}
        onClick={onActivate}
        type="button"
      >
        {activationInFlight ? 'Activating...' : 'Activate Powerup'}
      </button>
    </section>
  );
}
