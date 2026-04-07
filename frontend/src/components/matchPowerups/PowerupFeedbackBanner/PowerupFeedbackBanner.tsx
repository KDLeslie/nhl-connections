/* Purpose: Render UC-15 live explicit feedback and reconnect-summary messaging for in-match powerup outcomes. */

import React from 'react';
import type {
  MatchPowerupFeedbackRealtimeEvent,
  MatchPowerupReconnectSummaryItem
} from '../../../services/matchPowerupFeedbackTypes';

export interface PowerupFeedbackBannerProps {
  feedback: MatchPowerupFeedbackRealtimeEvent['payload'] | null;
  reconnectSummaries?: MatchPowerupReconnectSummaryItem[];
}

/**
 * Render the latest explicit feedback outcome and optional reconnect summaries.
 */
export function PowerupFeedbackBanner({
  feedback,
  reconnectSummaries = []
}: PowerupFeedbackBannerProps) {
  if (!feedback && reconnectSummaries.length === 0) {
    return null;
  }

  const latestReconnectSummary = reconnectSummaries[reconnectSummaries.length - 1] ?? null;

  return (
    <section aria-live="polite" className="powerup-feedback-banner" data-testid="powerup-feedback-banner">
      {feedback ? (
        <>
          <h3 data-testid="powerup-feedback-headline">{feedback.headlineMessage}</h3>
          <p data-testid="powerup-feedback-summary">{feedback.effectSummary}</p>
          {feedback.outcomeType === 'partial_effect' && feedback.partialEffect ? (
            <dl data-testid="powerup-feedback-partial-effect">
              <dt>Applied</dt>
              <dd>{feedback.partialEffect.appliedEffects.join(', ')}</dd>
              <dt>Not Applied</dt>
              <dd>{feedback.partialEffect.unappliedEffects.join(', ')}</dd>
            </dl>
          ) : null}
        </>
      ) : null}

      {latestReconnectSummary ? (
        <p data-testid="powerup-feedback-reconnect-summary">
          Reconnected update: {latestReconnectSummary.summaryMessage}
        </p>
      ) : null}
    </section>
  );
}
