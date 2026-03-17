/* Purpose: Render the available-state competitive-rating badge for UC-025 profile, queue, and match contexts. */
import React from 'react';
import type { CompetitiveRatingContext } from '../../../services/competitiveRating/competitiveRatingApiClient';

export interface CompetitiveRatingBadgeProps {
  context: CompetitiveRatingContext;
  eloRating: number;
  initializedAt: string;
  mode?: 'baseline_created' | 'existing_rating';
}

const contextLabels: Record<CompetitiveRatingContext, string> = {
  competitive_profile: 'Competitive Profile',
  ranked_match: 'Active Ranked Match',
  ranked_queue: 'Ranked Queue'
};

/**
 * Render the player's current available competitive rating.
 */
export function CompetitiveRatingBadge({
  context,
  eloRating,
  initializedAt,
  mode = 'existing_rating'
}: CompetitiveRatingBadgeProps) {
  return (
    <article className="competitive-rating-badge" data-testid="competitive-rating-badge">
      <p className="eyebrow">{contextLabels[context]}</p>
      <h2>
        {mode === 'baseline_created' ? 'Baseline Rating Created' : 'Current Competitive Rating'}
      </h2>
      <p data-testid="competitive-rating-value">{eloRating}</p>
      <p data-testid="competitive-rating-initialized">
        Initialized {new Date(initializedAt).toLocaleString('en-CA')}
      </p>
    </article>
  );
}
