/* Purpose: Render the UC-025 active ranked-match rating context with read-only visibility and gating feedback. */
import React, { useEffect, useMemo, useState } from 'react';
import { CompetitiveRatingBadge } from '../components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge';
import { CompetitiveRatingWarning } from '../components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning';
import type { ProfileSessionContext } from '../services/profileApiClient';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';

export interface MatchPageProps {
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveRatingStore>;
}

/**
 * Render read-only match-context competitive-rating visibility and ranked-start gating.
 */
export function MatchPage({ sessionContext = null, store }: MatchPageProps) {
  const ratingStore = useMemo(() => store ?? createCompetitiveRatingStore(), [store]);
  const [ratingState, setRatingState] = useState<CompetitiveRatingState>(ratingStore.getState());

  useEffect(() => ratingStore.subscribe(setRatingState), [ratingStore]);

  useEffect(() => {
    void ratingStore.loadForContext('ranked_match', sessionContext);
  }, [ratingStore, sessionContext]);

  const canStartRankedMatch = ratingState.status === 'available' && !ratingState.rankedEntryBlocked;

  return (
    <section className="match-page" data-testid="match-page">
      <header>
        <h1>Active Match Rating Visibility</h1>
        <p>This view shows a server-authoritative, read-only projection of your current rating.</p>
      </header>

      {ratingState.status === 'available' &&
      typeof ratingState.eloRating === 'number' &&
      typeof ratingState.initializedAt === 'string' ? (
        <CompetitiveRatingBadge
          context="ranked_match"
          eloRating={ratingState.eloRating}
          initializedAt={ratingState.initializedAt}
          mode={ratingState.ensureStatus ?? 'existing_rating'}
        />
      ) : (
        <CompetitiveRatingWarning
          code={
            ratingState.status === 'guest_restricted' || ratingState.status === 'access_denied'
              ? 'account_required'
              : 'temporary_unavailable'
          }
          message={
            ratingState.message ??
            'Competitive rating is unavailable in this match context until ensure succeeds.'
          }
          rankedEntryBlocked={ratingState.rankedEntryBlocked}
        />
      )}

      <button disabled={!canStartRankedMatch} type="button">
        {canStartRankedMatch ? 'Start Ranked Match' : 'Ranked Match Unavailable'}
      </button>
    </section>
  );
}
