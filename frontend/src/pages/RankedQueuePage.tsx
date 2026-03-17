/* Purpose: Render the UC-025 ranked-queue rating context and ranked-entry gating state. */
import React, { useEffect, useMemo, useState } from 'react';
import { CompetitiveRatingBadge } from '../components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge';
import { CompetitiveRatingWarning } from '../components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning';
import type { ProfileSessionContext } from '../services/profileApiClient';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';

export interface RankedQueuePageProps {
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveRatingStore>;
}

/**
 * Render the ranked queue competitive-rating status and entry button policy.
 */
export function RankedQueuePage({ sessionContext = null, store }: RankedQueuePageProps) {
  const ratingStore = useMemo(() => store ?? createCompetitiveRatingStore(), [store]);
  const [ratingState, setRatingState] = useState<CompetitiveRatingState>(ratingStore.getState());

  useEffect(() => ratingStore.subscribe(setRatingState), [ratingStore]);

  useEffect(() => {
    void ratingStore.loadForContext('ranked_queue', sessionContext);
  }, [ratingStore, sessionContext]);

  const canEnterQueue = ratingState.status === 'available' && !ratingState.rankedEntryBlocked;

  return (
    <section className="ranked-queue-page" data-testid="ranked-queue-page">
      <header>
        <h1>Ranked Queue Rating Check</h1>
        <p>Queue entry remains blocked unless your persistent competitive rating is available.</p>
      </header>

      {ratingState.status === 'available' &&
      typeof ratingState.eloRating === 'number' &&
      typeof ratingState.initializedAt === 'string' ? (
        <CompetitiveRatingBadge
          context="ranked_queue"
          eloRating={ratingState.eloRating}
          initializedAt={ratingState.initializedAt}
          mode={ratingState.ensureStatus ?? 'existing_rating'}
        />
      ) : null}

      {ratingState.status !== 'available' ? (
        <CompetitiveRatingWarning
          code={
            ratingState.status === 'guest_restricted' || ratingState.status === 'access_denied'
              ? 'account_required'
              : 'temporary_unavailable'
          }
          message={
            ratingState.message ??
            'Competitive rating is currently unavailable. Retry ensure before entering queue.'
          }
          rankedEntryBlocked={ratingState.rankedEntryBlocked}
        />
      ) : null}

      <button disabled={!canEnterQueue} type="button">
        {canEnterQueue ? 'Enter Ranked Queue' : 'Ranked Queue Unavailable'}
      </button>
    </section>
  );
}
