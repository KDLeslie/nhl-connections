/* Purpose: Display UC-13 accepted, rejected, reconnect, and conflict messaging for in-match powerup interactions. */
import React from 'react';
import type { MatchPowerupBanner } from '../../../state/matchPowerupStore';

export interface PowerupActivationBannerProps {
  banner: MatchPowerupBanner | null;
}

/**
 * Render a status banner for the latest powerup activation or synchronization message.
 */
export function PowerupActivationBanner({ banner }: PowerupActivationBannerProps) {
  if (!banner) {
    return null;
  }

  return (
    <p
      className={`powerup-activation-banner tone-${banner.tone}`}
      data-testid="powerup-activation-banner"
      role="status"
    >
      {banner.message}
    </p>
  );
}
