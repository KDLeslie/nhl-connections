/* Purpose: Render one UC-12 pre-match powerup option card with selectable and mode-ineligible states. */
import React from 'react';
import type { PrematchPowerupOption } from '../../../services/prematchPowerupLoadoutTypes';

/**
 * Render one powerup option card for the pre-match loadout picker.
 */
export function PowerupOptionCard({
  disabled = false,
  isSelected,
  onToggle,
  option
}: {
  disabled?: boolean;
  isSelected: boolean;
  onToggle: (powerupId: string, nextSelected: boolean) => void;
  option: PrematchPowerupOption;
}) {
  const selectionDisabled = disabled || (!isSelected && option.selectable === false);
  const buttonLabel = isSelected ? 'Remove' : 'Select';
  const statusText =
    option.availabilityState === 'available'
      ? 'Available'
      : option.unavailabilityReason ?? 'Unavailable for this mode.';

  return (
    <article
      aria-label={`${option.displayName} powerup option`}
      data-testid={`powerup-option-${option.powerupId}`}
    >
      <h4>{option.displayName}</h4>
      <p>{option.description}</p>
      <p data-testid={`powerup-status-${option.powerupId}`}>{statusText}</p>
      <button
        aria-pressed={isSelected}
        data-testid={`powerup-toggle-${option.powerupId}`}
        disabled={selectionDisabled}
        onClick={() => onToggle(option.powerupId, !isSelected)}
        type="button"
      >
        {buttonLabel}
      </button>
    </article>
  );
}
