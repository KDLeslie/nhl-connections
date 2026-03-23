/* Purpose: Render a UC-08 spectator overlay that communicates input lockout while keeping turn visibility. */
import React from 'react';

export interface SpectatorInputOverlayProps {
  isSpectator: boolean;
  message?: string;
}

/**
 * Render one non-interactive overlay while the current user is a spectator.
 */
export function SpectatorInputOverlay({
  isSpectator,
  message = 'Spectator mode: gameplay input is disabled.'
}: SpectatorInputOverlayProps) {
  if (!isSpectator) {
    return null;
  }

  return (
    <div aria-live="polite" data-testid="spectator-input-overlay" role="note">
      {message}
    </div>
  );
}
