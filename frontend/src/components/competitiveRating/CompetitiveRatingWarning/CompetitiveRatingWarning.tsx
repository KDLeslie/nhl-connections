/* Purpose: Render warning and restriction messaging when competitive-rating availability is limited. */
import React from 'react';

export interface CompetitiveRatingWarningProps {
  code: 'account_required' | 'temporary_unavailable';
  message: string;
  rankedEntryBlocked?: boolean;
}

/**
 * Render account-required or temporary-unavailable warning guidance.
 */
export function CompetitiveRatingWarning({
  code,
  message,
  rankedEntryBlocked = false
}: CompetitiveRatingWarningProps) {
  return (
    <article className="competitive-rating-warning" data-testid="competitive-rating-warning">
      <h2>
        {code === 'account_required'
          ? 'Account Required for Ranked Tracking'
          : 'Competitive Rating Temporarily Unavailable'}
      </h2>
      <p data-testid="competitive-rating-warning-message">{message}</p>
      {rankedEntryBlocked ? (
        <p data-testid="competitive-rating-warning-blocked">
          Ranked queue and active ranked match entry stay blocked until this is resolved.
        </p>
      ) : (
        <p data-testid="competitive-rating-warning-profile">
          You can continue viewing this context while ranked entry remains protected.
        </p>
      )}
    </article>
  );
}
