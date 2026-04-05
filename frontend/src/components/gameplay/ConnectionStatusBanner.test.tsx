/* Purpose: Verify UC-46 connection status banner renders opponent status messaging. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConnectionStatusBanner } from './ConnectionStatusBanner';

describe('ConnectionStatusBanner', () => {
  it('renders nothing when status is not provided', () => {
    const { container } = render(<ConnectionStatusBanner opponentId="opponent-1" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders disconnect and reconnect messaging with opponent identity', () => {
    const { rerender } = render(
      <ConnectionStatusBanner
        opponentId="opponent-1"
        statusType="opponent_disconnected"
        statusText="Opponent opponent-1 disconnected."
      />
    );
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent('opponent-1');
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/disconnected/i);

    rerender(
      <ConnectionStatusBanner
        opponentId="opponent-1"
        statusType="opponent_reconnected"
        occurredAt="2026-04-01T12:00:00.000Z"
      />
    );
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/reconnected/i);
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/updated/i);
  });
});
