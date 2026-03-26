/* Purpose: Render UC-42 connection-state and required-action feedback during reconnect and sync-loss flows. */
import React from 'react';

export interface ConnectionStatusBannerProps {
  connectionState: 'connected' | 'reconnecting' | 'disconnected';
  requiredAction?: 'none' | 'wait_for_reconnect_or_rejoin';
  syncStateReason?: 'none' | 'network_interruption' | 'reconnect_window_expired';
}

export function ConnectionStatusBanner({
  connectionState,
  requiredAction = 'none',
  syncStateReason = 'none'
}: ConnectionStatusBannerProps) {
  if (connectionState === 'connected') {
    return null;
  }

  const copy =
    connectionState === 'reconnecting'
      ? 'Reconnecting to the authoritative match state.'
      : 'Connection window expired. Live sync is no longer active.';

  return (
    <section aria-live="polite" data-testid="connection-status-banner">
      <p>{copy}</p>
      <p>Reason: {syncStateReason}</p>
      {requiredAction === 'wait_for_reconnect_or_rejoin' ? (
        <p>Wait for reconnect or rejoin to restore live play.</p>
      ) : null}
    </section>
  );
}
