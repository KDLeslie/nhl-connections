/* Purpose: Render UC-13 target selection controls when an in-match powerup requires participant targeting. */
import React from 'react';

export interface PowerupTargetOption {
  label: string;
  participantId: string;
}

export interface PowerupTargetPickerProps {
  disabled?: boolean;
  onSelectTarget: (participantId: string) => void;
  selectedTargetParticipantId: string | null;
  targets: PowerupTargetOption[];
}

/**
 * Render a target selector for targeted in-match powerup activation flows.
 */
export function PowerupTargetPicker({
  disabled = false,
  onSelectTarget,
  selectedTargetParticipantId,
  targets
}: PowerupTargetPickerProps) {
  return (
    <label>
      Target
      <select
        aria-label="Powerup target"
        data-testid="powerup-target-picker"
        disabled={disabled}
        onChange={(event) => onSelectTarget(event.target.value)}
        value={selectedTargetParticipantId ?? ''}
      >
        <option value="">Choose a target</option>
        {targets.map((target) => (
          <option key={target.participantId} value={target.participantId}>
            {target.label}
          </option>
        ))}
      </select>
    </label>
  );
}
