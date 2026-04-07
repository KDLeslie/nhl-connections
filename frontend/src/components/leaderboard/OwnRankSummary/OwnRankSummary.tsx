/* Purpose: Render UC-29 own-rank context when the requesting player is highlighted, separate-ranked, or unranked. */
import React from 'react';
import type { CompetitiveLeaderboardOwnRankContext } from '../../../services/competitiveLeaderboardApi';

export interface OwnRankSummaryProps {
  ownRankContext: CompetitiveLeaderboardOwnRankContext | null;
}

/**
 * Render own-rank context below the leaderboard list when personalization is available.
 */
export function OwnRankSummary({ ownRankContext }: OwnRankSummaryProps) {
  if (!ownRankContext) {
    return null;
  }

  if (ownRankContext.contextState === 'highlighted_in_view') {
    return (
      <aside className="own-rank-summary" data-testid="own-rank-summary">
        <p className="own-rank-summary__label">Your Standing</p>
        Your rank is highlighted in the visible leaderboard entries.
      </aside>
    );
  }

  if (ownRankContext.contextState === 'separate_rank_summary') {
    return (
      <aside className="own-rank-summary" data-testid="own-rank-summary">
        <p className="own-rank-summary__label">Your Standing</p>
        You are currently ranked #{ownRankContext.rankPosition} in this view.
      </aside>
    );
  }

  if (ownRankContext.contextState === 'unranked') {
    return (
      <aside className="own-rank-summary" data-testid="own-rank-summary">
        <p className="own-rank-summary__label">Your Standing</p>
        You are currently unranked in this view.
      </aside>
    );
  }

  return null;
}
