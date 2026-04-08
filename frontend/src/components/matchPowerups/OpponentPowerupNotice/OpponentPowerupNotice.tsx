/* Purpose: Render UC-16 live opponent usage notices with actor, effect, and authoritative ordering context. */

import React from 'react';
import type { OpponentPowerupUsageEventPayload } from '../../../services/opponentPowerupUsageTypes';

export interface OpponentPowerupNoticeProps {
  notice: OpponentPowerupUsageEventPayload | null;
  orderedNotices?: OpponentPowerupUsageEventPayload[];
}

/**
 * Render the latest live opponent usage notice.
 */
export function OpponentPowerupNotice({
  notice,
  orderedNotices = []
}: OpponentPowerupNoticeProps) {
  if (!notice) {
    return null;
  }

  return (
    <section aria-live="polite" data-testid="opponent-powerup-notice">
      <h3 data-testid="opponent-powerup-notice-headline">{notice.headlineText}</h3>
      <p data-testid="opponent-powerup-notice-actor">
        Triggered by opponent {notice.initiatingParticipantId}
      </p>
      <p data-testid="opponent-powerup-notice-summary">{notice.effectSummary}</p>
      <p data-testid="opponent-powerup-notice-sequence">Sequence {notice.sequenceNumber}</p>
      {orderedNotices.length > 1 ? (
        <p data-testid="opponent-powerup-notice-queue-size">
          {orderedNotices.length} opponent usage notices in order.
        </p>
      ) : null}
    </section>
  );
}
