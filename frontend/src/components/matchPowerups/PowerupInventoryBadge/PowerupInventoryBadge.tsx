/* Purpose: Display the current remaining-use count for one selected in-match powerup. */
import React from 'react';

export interface PowerupInventoryBadgeProps {
  lastOutcome?: string | null;
  powerupLabel: string;
  remainingUses: number;
}

/**
 * Render remaining in-match uses for the selected powerup, including exhausted states.
 */
export function PowerupInventoryBadge({
  lastOutcome = null,
  powerupLabel,
  remainingUses
}: PowerupInventoryBadgeProps) {
  const exhausted = remainingUses <= 0;

  return (
    <section className="powerup-inventory-badge" data-testid="powerup-inventory-badge">
      <p className="powerup-inventory-badge__label">{powerupLabel}</p>
      <p className="powerup-inventory-badge__count" data-testid="powerup-inventory-count">
        Remaining uses: {remainingUses}
      </p>
      <p className="powerup-inventory-badge__status" data-testid="powerup-inventory-status">
        {exhausted ? 'Exhausted' : 'Available'}
      </p>
      {lastOutcome ? (
        <p className="powerup-inventory-badge__outcome" data-testid="powerup-inventory-outcome">
          Last outcome: {lastOutcome}
        </p>
      ) : null}
    </section>
  );
}
