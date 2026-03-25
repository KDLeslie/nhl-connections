/* Purpose: Render UC-10 timeout outcomes and submission-blocking guidance in a single authoritative result banner. */
import React from 'react';
import type { TimeoutResultViewState } from '../../services/timeout/timeoutViewState';

export interface TimeoutResultBannerProps {
  currentParticipantId?: string;
  timeoutResult: TimeoutResultViewState | null;
}

function formatOutcomeMessage(timeoutResult: TimeoutResultViewState) {
  if (timeoutResult.outcome === 'match_ended') {
    if (timeoutResult.winnerParticipantId) {
      return `Match ended by timeout. Winner: ${timeoutResult.winnerParticipantId}.`;
    }

    return 'Match ended by timeout.';
  }

  return `${timeoutResult.participantId} was eliminated after the turn timer expired.`;
}

/**
 * Render one timeout result banner for participants and spectators.
 */
export function TimeoutResultBanner({
  currentParticipantId,
  timeoutResult
}: TimeoutResultBannerProps) {
  if (!timeoutResult) {
    return null;
  }

  const isTimedOutParticipant = currentParticipantId === timeoutResult.participantId;

  return (
    <section aria-live="assertive" data-testid="timeout-result-banner" role="status">
      <p data-testid="timeout-result-message">{formatOutcomeMessage(timeoutResult)}</p>
      <p data-testid="timeout-result-timestamp">Resolved at: {timeoutResult.resolvedAt}</p>
      <p data-testid="timeout-result-reason">Reason: {timeoutResult.reason}</p>
      {isTimedOutParticipant ? (
        <p data-testid="timeout-result-submission-blocked">
          You can no longer submit moves after timing out.
        </p>
      ) : null}
    </section>
  );
}
