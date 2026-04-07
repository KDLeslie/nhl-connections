/* Purpose: Render UC-15 fallback notice messaging when malformed feedback payloads require authoritative refresh. */

import React from 'react';
import type { MatchPowerupFallbackNoticeState } from '../../../state/matchPowerupFeedbackStore';

export interface PowerupFallbackNoticeProps {
  notice: MatchPowerupFallbackNoticeState | null;
}

/**
 * Render a fallback recovery notice for corrected feedback summaries.
 */
export function PowerupFallbackNotice({ notice }: PowerupFallbackNoticeProps) {
  if (!notice) {
    return null;
  }

  return (
    <section className="powerup-fallback-notice" data-testid="powerup-fallback-notice">
      <p data-testid="powerup-fallback-message">{notice.fallbackNoticeText}</p>
      <p data-testid="powerup-fallback-summary">{notice.summaryMessage}</p>
    </section>
  );
}
