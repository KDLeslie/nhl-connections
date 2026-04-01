/* Purpose: Render finalized post-match rating outcomes for UC-26. */
import React from 'react';

export interface PostMatchRatingOutcomeProps {
  headline?: string;
  policyLabel: 'standard' | 'provisional';
  ratingDelta: number;
  updatedEloRating: number;
}

function formatDelta(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}

function resolvePolicyLabel(label: 'standard' | 'provisional') {
  return label === 'provisional' ? 'Provisional Rating Update' : 'Standard Rating Update';
}

export function PostMatchRatingOutcome({
  headline = 'Rating Update',
  policyLabel,
  ratingDelta,
  updatedEloRating
}: PostMatchRatingOutcomeProps) {
  return (
    <section data-testid="post-match-rating-outcome">
      <h3>{headline}</h3>
      <p data-testid="post-match-rating-policy">{resolvePolicyLabel(policyLabel)}</p>
      <div>
        <span data-testid="post-match-rating-delta">{formatDelta(ratingDelta)}</span>
        <span data-testid="post-match-rating-total">{updatedEloRating}</span>
      </div>
      <p>Rating change is finalized for this match.</p>
    </section>
  );
}
