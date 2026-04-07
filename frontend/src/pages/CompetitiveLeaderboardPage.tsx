/* Purpose: Render the UC-29 / SC-29 / AT-29 competitive-leaderboard page entrypoint for frontend integration. */
import React from 'react';
import { CompetitiveLeaderboard } from '../components/leaderboard/CompetitiveLeaderboard/CompetitiveLeaderboard';
import type { ProfileSessionContext } from '../services/profileApiClient';

export interface CompetitiveLeaderboardPageProps {
  sessionContext?: ProfileSessionContext | null;
}

/**
 * Render the standalone competitive leaderboard page shell.
 */
export function CompetitiveLeaderboardPage({
  sessionContext = null
}: CompetitiveLeaderboardPageProps) {
  return (
    <section className="competitive-leaderboard-page" data-testid="competitive-leaderboard-page">
      <header className="competitive-leaderboard-page__header">
        <p className="eyebrow">Ranked Arena</p>
        <h1>Competitive Leaderboard</h1>
        <p>Track who is leading ranked play and compare your own standing in context.</p>
      </header>
      <CompetitiveLeaderboard sessionContext={sessionContext} />
    </section>
  );
}
