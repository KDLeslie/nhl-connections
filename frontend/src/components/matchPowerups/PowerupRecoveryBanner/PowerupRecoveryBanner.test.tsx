/* Purpose: Verify PowerupRecoveryBanner only renders when a rollback message is available. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupRecoveryBanner } from './PowerupRecoveryBanner';

describe('PowerupRecoveryBanner', () => {
  it('renders nothing when no message is present', () => {
    render(<PowerupRecoveryBanner message={null} />);

    expect(screen.queryByTestId('powerup-recovery-banner')).toBeNull();
  });

  it('renders rollback messaging when provided', () => {
    render(
      <PowerupRecoveryBanner message="Powerup effect was rolled back after finalization failure." />
    );

    expect(screen.getByTestId('powerup-recovery-banner')).toHaveTextContent(/recovery notice/i);
    expect(screen.getByText(/rolled back/i)).toBeInTheDocument();
  });
});
