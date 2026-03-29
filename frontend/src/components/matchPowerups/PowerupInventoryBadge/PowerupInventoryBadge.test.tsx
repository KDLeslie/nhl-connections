/* Purpose: Verify PowerupInventoryBadge renders available and exhausted inventory states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupInventoryBadge } from './PowerupInventoryBadge';

describe('PowerupInventoryBadge', () => {
  it('renders available inventory state and last outcome', () => {
    render(
      <PowerupInventoryBadge
        lastOutcome="consumed"
        powerupLabel="Momentum Boost"
        remainingUses={2}
      />
    );

    expect(screen.getByText('Momentum Boost')).toBeInTheDocument();
    expect(screen.getByTestId('powerup-inventory-count')).toHaveTextContent('Remaining uses: 2');
    expect(screen.getByTestId('powerup-inventory-status')).toHaveTextContent('Available');
    expect(screen.getByTestId('powerup-inventory-outcome')).toHaveTextContent('Last outcome: consumed');
  });

  it('renders exhausted state when remaining uses are zero', () => {
    render(<PowerupInventoryBadge powerupLabel="Momentum Boost" remainingUses={0} />);

    expect(screen.getByTestId('powerup-inventory-status')).toHaveTextContent('Exhausted');
    expect(screen.queryByTestId('powerup-inventory-outcome')).toBeNull();
  });
});
