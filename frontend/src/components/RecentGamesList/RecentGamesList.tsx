/* Purpose: Render recent-game summary items or the required empty and unavailable profile states. */
import React from 'react';
import type { RecentGameSummaryItem } from '../../services/profileApiClient';

export interface RecentGamesListProps {
  games?: RecentGameSummaryItem[];
  missing?: boolean;
}

/**
 * Render the recent-games portion of the profile snapshot in its fixed presentation order.
 */
export function RecentGamesList({ games = [], missing = false }: RecentGamesListProps) {
  if (missing) {
    return (
      <article className="profile-callout" data-testid="recent-games-unavailable">
        <h3>Recent Games</h3>
        <p>Recent games are unavailable right now.</p>
      </article>
    );
  }

  if (games.length === 0) {
    return (
      <article className="profile-callout" data-testid="recent-games-empty">
        <h3>Recent Games</h3>
        <p>No recent games yet.</p>
      </article>
    );
  }

  return (
    <article>
      <h3>Recent Games</h3>
      <ul className="recent-games-list" data-testid="recent-games-list">
        {games.map((game) => (
          <li key={game.gameId}>
            <strong>{game.opponentLabel}</strong>
            <span>{game.outcome}</span>
            <span>{new Date(game.playedAt).toLocaleString('en-CA')}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
