/* Purpose: Communicate UC-20 read-only spectator restrictions and hidden match-view details. */
import React from 'react';
import { spectatorModeConfig } from '../../config/inviteConfig';

export interface SpectatorModeBannerProps {
  errorMessage?: string | null;
  hiddenFeatures?: string[];
  isConnecting?: boolean;
  message?: string | null;
}

/**
 * Render the spectator-mode banner with read-only restrictions and hidden-feature messaging.
 */
export function SpectatorModeBanner({
  errorMessage = null,
  hiddenFeatures = ['Validation details', 'Private chat'],
  isConnecting = false,
  message = null
}: SpectatorModeBannerProps) {
  const title = isConnecting ? 'Connecting spectator view' : spectatorModeConfig.title;
  const body =
    message ??
    (isConnecting ? spectatorModeConfig.connectingCopy : spectatorModeConfig.liveCopy);

  return (
    <section
      aria-live="polite"
      className="spectator-mode-banner"
      data-testid="spectator-mode-banner"
    >
      <h2>{title}</h2>
      <p>{body}</p>
      <p>{spectatorModeConfig.inputLockCopy}</p>
      {hiddenFeatures.length > 0 ? (
        <p>
          {spectatorModeConfig.hiddenFeaturesLabel}: {hiddenFeatures.join(', ')}.
        </p>
      ) : null}
      {errorMessage ? <p role="alert">{errorMessage}</p> : null}
    </section>
  );
}
