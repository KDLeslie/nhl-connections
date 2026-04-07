/* Purpose: Verify UC-13 powerup activation banner rendering for hidden, success, and rejection message states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PowerupActivationBanner } from './PowerupActivationBanner';

describe('PowerupActivationBanner', () => {
  it('renders nothing when no banner is present', () => {
    render(<PowerupActivationBanner banner={null} />);

    expect(screen.queryByTestId('powerup-activation-banner')).toBeNull();
  });

  it('renders success and error banner states', () => {
    const { rerender } = render(
      <PowerupActivationBanner
        banner={{
          message: 'Powerup activated successfully.',
          tone: 'success'
        }}
      />
    );

    expect(screen.getByTestId('powerup-activation-banner')).toHaveClass('tone-success');
    expect(screen.getByText('Powerup activated successfully.')).toBeInTheDocument();

    rerender(
      <PowerupActivationBanner
        banner={{
          message: 'Another valid activation was accepted first.',
          tone: 'error'
        }}
      />
    );

    expect(screen.getByTestId('powerup-activation-banner')).toHaveClass('tone-error');
    expect(screen.getByText('Another valid activation was accepted first.')).toBeInTheDocument();
  });
});
