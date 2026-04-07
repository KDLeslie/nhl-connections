/* Purpose: Render UC-16 text fallback notice content when rich opponent usage presentation cannot render. */

import React from 'react';
import type { OpponentPowerupFallbackNoticeState } from '../../../state/opponentPowerupUsageStore';

export interface OpponentPowerupFallbackNoticeProps {
  notice: OpponentPowerupFallbackNoticeState | null;
}

/**
 * Render a text fallback notice for opponent usage.
 */
export function OpponentPowerupFallbackNotice({ notice }: OpponentPowerupFallbackNoticeProps) {
  if (!notice) {
    return null;
  }

  return (
    <section data-testid="opponent-powerup-fallback-notice">
      <p data-testid="opponent-powerup-fallback-headline">{notice.headlineText}</p>
      <p data-testid="opponent-powerup-fallback-summary">{notice.effectSummary}</p>
    </section>
  );
}
