/* Purpose: Present UC-26 post-match rating outcomes and pending states for a ranked match. */
import React, { useEffect, useMemo, useState } from 'react';
import { PostMatchRatingOutcome } from '../components/competitiveRating/PostMatchRatingOutcome/PostMatchRatingOutcome';
import { RatingPendingStatus } from '../components/competitiveRating/RatingPendingStatus/RatingPendingStatus';
import type { ProfileSessionContext } from '../services/profileApiClient';
import {
  createMatchRatingOutcomeStore,
  type MatchRatingOutcomeState
} from '../state/competitiveRating/matchRatingOutcomeState';

export interface MatchResultsPageProps {
  matchId?: string | null;
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createMatchRatingOutcomeStore>;
}

function renderOutcome(state: MatchRatingOutcomeState) {
  if (state.status === 'loading') {
    return (
      <article data-testid="match-results-loading">
        <p>Loading rating outcome...</p>
      </article>
    );
  }

  if (
    state.status === 'finalized' &&
    typeof state.ratingDelta === 'number' &&
    typeof state.updatedEloRating === 'number' &&
    state.policyLabel &&
    state.policyLabel !== 'none'
  ) {
    return (
      <PostMatchRatingOutcome
        headline="Rating Update"
        policyLabel={state.policyLabel}
        ratingDelta={state.ratingDelta}
        updatedEloRating={state.updatedEloRating}
      />
    );
  }

  if (state.status === 'pending' || state.status === 'under_adjudication') {
    return (
      <RatingPendingStatus
        message={state.message ?? 'Rating update pending.'}
        status={state.status}
      />
    );
  }

  if (state.status === 'access_denied' || state.status === 'not_found' || state.status === 'error') {
    return (
      <article data-testid="match-results-error">
        <p>{state.message ?? 'Match rating outcome is unavailable.'}</p>
      </article>
    );
  }

  return (
    <article data-testid="match-results-idle">
      <p>Match rating outcomes will appear once available.</p>
    </article>
  );
}

export function MatchResultsPage({
  matchId = null,
  sessionContext = null,
  store
}: MatchResultsPageProps) {
  const outcomeStore = useMemo(() => store ?? createMatchRatingOutcomeStore(), [store]);
  const [outcomeState, setOutcomeState] = useState<MatchRatingOutcomeState>(
    outcomeStore.getState()
  );

  useEffect(() => {
    const unsubscribe = outcomeStore.subscribe(setOutcomeState);
    return () => {
      unsubscribe();
    };
  }, [outcomeStore]);

  useEffect(() => {
    if (!matchId || !sessionContext) {
      return;
    }

    void outcomeStore.loadOutcome({
      matchId,
      sessionContext
    });
  }, [matchId, outcomeStore, sessionContext]);

  return (
    <section className="match-results-page" data-testid="match-results-page">
      <header>
        <h1>Match Results</h1>
        <p>Review your finalized rating outcome for this ranked match.</p>
      </header>
      {renderOutcome(outcomeState)}
    </section>
  );
}
