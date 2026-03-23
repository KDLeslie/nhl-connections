/* Purpose: Verify SpectatorInputOverlay visibility and message rendering for spectator vs participant states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpectatorInputOverlay } from './SpectatorInputOverlay';

describe('SpectatorInputOverlay', () => {
  it('renders nothing when the viewer is not a spectator', () => {
    const { container } = render(<SpectatorInputOverlay isSpectator={false} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders default lockout copy when spectator mode is active', () => {
    render(<SpectatorInputOverlay isSpectator={true} />);

    expect(screen.getByTestId('spectator-input-overlay')).toHaveTextContent(/input is disabled/i);
  });

  it('renders custom spectator lockout copy when provided', () => {
    render(
      <SpectatorInputOverlay
        isSpectator={true}
        message="Spectators can observe but cannot submit guesses."
      />
    );

    expect(screen.getByTestId('spectator-input-overlay')).toHaveTextContent(
      /cannot submit guesses/i
    );
  });
});
