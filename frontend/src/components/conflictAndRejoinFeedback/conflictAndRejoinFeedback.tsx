/* Purpose: Render UC-40 conflict and rejoin eligibility feedback for impacted participants. */
import React from 'react';

export interface ConflictAndRejoinFeedbackProps {
  canRejoin: boolean;
  conflictMessage: string | null;
  timerLossApplied: boolean;
}

/**
 * Render one compact conflict/rejoin feedback panel.
 */
export function ConflictAndRejoinFeedback({
  canRejoin,
  conflictMessage,
  timerLossApplied
}: ConflictAndRejoinFeedbackProps) {
  return (
    <section aria-label="Conflict and rejoin feedback" data-testid="conflict-and-rejoin-feedback">
      <p data-testid="conflict-feedback-message">
        {conflictMessage ?? 'No conflict. Your latest authoritative state is current.'}
      </p>
      <p data-testid="rejoin-feedback-status">
        {timerLossApplied
          ? 'Timer loss applied. Rejoin is no longer available.'
          : canRejoin
            ? 'Reconnect before timer loss to continue this match.'
            : 'Rejoin currently unavailable.'}
      </p>
    </section>
  );
}
