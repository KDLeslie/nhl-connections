/* Purpose: Render ranked match assignment, delay, requeue, and timeout notices from canonical queue state. */
import React from 'react';
import type { RankedMatchmakingState } from '../../../state/matchmaking/rankedMatchmakingState';

/**
 * Render assignment outcome notices for one ranked queue request.
 */
export function MatchAssignmentNotice({
  state
}: {
  state: RankedMatchmakingState;
}) {
  if (!state.requestId) {
    return (
      <section aria-live="polite" data-testid="match-assignment-notice-idle">
        <p>No active ranked queue request yet.</p>
      </section>
    );
  }

  if (state.viewState === 'matched' && state.matchId) {
    return (
      <section aria-live="polite" data-testid="match-assignment-notice-matched">
        <h3>Match Assigned</h3>
        <p>
          Your ranked match <strong>{state.matchId}</strong> is ready.
        </p>
      </section>
    );
  }

  if (state.messageCode === 'RANKED_QUEUE_CREATION_DELAY' || state.viewState === 'delayed') {
    return (
      <section aria-live="assertive" data-testid="match-assignment-notice-delay">
        <h3>Creation Delay</h3>
        <p>{state.message}</p>
      </section>
    );
  }

  if (state.messageCode === 'RANKED_QUEUE_REQUEUED' || state.viewState === 'requeued') {
    return (
      <section aria-live="polite" data-testid="match-assignment-notice-requeued">
        <h3>Requeued</h3>
        <p>{state.message}</p>
      </section>
    );
  }

  if (state.viewState === 'timed_out') {
    return (
      <section aria-live="assertive" data-testid="match-assignment-notice-timeout">
        <h3>No Match Found</h3>
        <p>{state.message}</p>
      </section>
    );
  }

  return (
    <section aria-live="polite" data-testid="match-assignment-notice-searching">
      <h3>Queue Active</h3>
      <p>{state.message}</p>
    </section>
  );
}
