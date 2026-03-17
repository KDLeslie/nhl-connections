/* Purpose: Render the UC-025 competitive-profile rating surface with available and warning states. */
import React, { useEffect, useMemo, useState } from 'react';
import { CompetitiveRatingBadge } from '../components/competitiveRating/CompetitiveRatingBadge/CompetitiveRatingBadge';
import { CompetitiveRatingWarning } from '../components/competitiveRating/CompetitiveRatingWarning/CompetitiveRatingWarning';
import type { ProfileSessionContext } from '../services/profileApiClient';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';

export interface CompetitiveProfilePageProps {
  sessionContext?: ProfileSessionContext | null;
  store?: ReturnType<typeof createCompetitiveRatingStore>;
}

/**
 * Render the competitive-profile rating context for first-time and returning players.
 */
export function CompetitiveProfilePage({
  sessionContext = null,
  store
}: CompetitiveProfilePageProps) {
  const ratingStore = useMemo(() => store ?? createCompetitiveRatingStore(), [store]);
  const [ratingState, setRatingState] = useState<CompetitiveRatingState>(ratingStore.getState());

  useEffect(() => ratingStore.subscribe(setRatingState), [ratingStore]);

  useEffect(() => {
    void ratingStore.loadForContext('competitive_profile', sessionContext);
  }, [ratingStore, sessionContext]);

  function renderState() {
    if (ratingState.status === 'loading') {
      return (
        <article data-testid="competitive-profile-loading">
          <p>Loading competitive rating...</p>
        </article>
      );
    }

    if (
      ratingState.status === 'available' &&
      typeof ratingState.eloRating === 'number' &&
      typeof ratingState.initializedAt === 'string'
    ) {
      return (
        <CompetitiveRatingBadge
          context="competitive_profile"
          eloRating={ratingState.eloRating}
          initializedAt={ratingState.initializedAt}
          mode={ratingState.ensureStatus ?? 'existing_rating'}
        />
      );
    }

    if (
      ratingState.status === 'temporary_unavailable' ||
      ratingState.status === 'guest_restricted' ||
      ratingState.status === 'access_denied' ||
      ratingState.status === 'not_initialized'
    ) {
      const warningCode =
        ratingState.status === 'guest_restricted' ||
        ratingState.status === 'access_denied' ||
        ratingState.messageCode === 'ACCOUNT_REQUIRED'
          ? 'account_required'
          : 'temporary_unavailable';

      return (
        <CompetitiveRatingWarning
          code={warningCode}
          message={
            ratingState.message ??
            'Competitive rating is not yet available in this context. Trigger ensure to continue.'
          }
          rankedEntryBlocked={ratingState.rankedEntryBlocked}
        />
      );
    }

    return (
      <article data-testid="competitive-profile-idle">
        <p>Competitive rating will appear here when this context is activated.</p>
      </article>
    );
  }

  return (
    <section className="competitive-profile-page" data-testid="competitive-profile-page">
      <header>
        <h1>Competitive Profile Rating</h1>
        <p>View your persistent competitive rating and warning state in profile context.</p>
      </header>
      {renderState()}
    </section>
  );
}
