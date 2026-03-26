/* Purpose: Verify the UC-42 connection status banner covers reconnecting, disconnected, and hidden-connected branches. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConnectionStatusBanner } from './connection-status-banner';

describe('ConnectionStatusBanner', () => {
  it('renders nothing when the connection is healthy', () => {
    const { container } = render(<ConnectionStatusBanner connectionState="connected" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders reconnecting and disconnected messaging branches', () => {
    const { rerender } = render(
      <ConnectionStatusBanner
        connectionState="reconnecting"
        syncStateReason="network_interruption"
      />
    );
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/reconnecting/i);
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/network_interruption/i);

    rerender(
      <ConnectionStatusBanner
        connectionState="disconnected"
        requiredAction="wait_for_reconnect_or_rejoin"
        syncStateReason="reconnect_window_expired"
      />
    );
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/connection window expired/i);
    expect(screen.getByTestId('connection-status-banner')).toHaveTextContent(/wait for reconnect or rejoin/i);
  });
});
