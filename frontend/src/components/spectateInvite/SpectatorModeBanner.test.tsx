/* Purpose: Verify the UC-20 spectator banner communicates read-only restrictions, sync status, and hidden-view messaging. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SpectatorModeBanner } from './SpectatorModeBanner';

describe('SpectatorModeBanner', () => {
  it('renders the default read-only spectator messaging', () => {
    render(<SpectatorModeBanner />);

    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent('Spectator Mode');
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'You are watching the match in read-only spectator mode.'
    );
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Gameplay inputs are disabled while spectating.'
    );
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Hidden from spectators: Validation details, Private chat.'
    );
  });

  it('renders connecting state with custom copy', () => {
    const { rerender } = render(
      <SpectatorModeBanner
        isConnecting
        message="Synchronizing the latest turn and timer state."
      />
    );

    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent('Connecting spectator view');
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Synchronizing the latest turn and timer state.'
    );

    rerender(<SpectatorModeBanner isConnecting />);
    expect(screen.getByTestId('spectator-mode-banner')).toHaveTextContent(
      'Connecting to the live match state. Gameplay inputs stay disabled until sync completes.'
    );
  });

  it('renders alert feedback and omits hidden-feature copy when none are provided', () => {
    render(
      <SpectatorModeBanner
        errorMessage="Realtime sync failed."
        hiddenFeatures={[]}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Realtime sync failed.');
    expect(screen.getByTestId('spectator-mode-banner')).not.toHaveTextContent(
      'Hidden from spectators'
    );
  });
});
