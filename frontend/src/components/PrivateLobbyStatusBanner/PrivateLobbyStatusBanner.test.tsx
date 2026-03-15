/* Purpose: Verify the status banner communicates auth, recovery, and ready-state lobby messages. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PrivateLobbyStatusBanner } from './PrivateLobbyStatusBanner';

describe('PrivateLobbyStatusBanner', () => {
  it('renders needs-auth, recoverable-error, and connected variants', () => {
    const { rerender } = render(
      <PrivateLobbyStatusBanner
        kind="needs_auth"
        message="Sign in to create a private lobby."
      />
    );

    expect(screen.getByTestId('private-lobby-status-banner')).toHaveTextContent(
      'Sign in to create a private lobby.'
    );

    rerender(
      <PrivateLobbyStatusBanner
        kind="recoverable_error"
        message="Retry in a moment."
        retryAfterSeconds={60}
      />
    );
    expect(screen.getByTestId('private-lobby-status-banner')).toHaveTextContent('Retry in a moment.');
    expect(screen.getByTestId('private-lobby-status-banner')).toHaveTextContent('60');

    rerender(
      <PrivateLobbyStatusBanner
        kind="connected"
        message="Host connected. Share the invite when ready."
      />
    );
    expect(screen.getByTestId('private-lobby-status-banner')).toHaveTextContent(
      'Host connected. Share the invite when ready.'
    );
  });
});
