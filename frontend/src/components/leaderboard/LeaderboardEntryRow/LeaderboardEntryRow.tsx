/* Purpose: Render one UC-29 leaderboard row with rank, identity, ELO, and win-loss summary fields. */
import React from 'react';
import type { CompetitiveLeaderboardEntry } from '../../../services/competitiveLeaderboardApi';

export interface LeaderboardEntryRowProps {
  entry: CompetitiveLeaderboardEntry;
}

/**
 * Render one player row in the competitive leaderboard.
 */
export function LeaderboardEntryRow({ entry }: LeaderboardEntryRowProps) {
  return (
    <li
      className={`leaderboard-entry-row${entry.isRequestingPlayer ? ' leaderboard-entry-row--requesting' : ''}`}
      data-testid="leaderboard-entry-row"
    >
      <div className="leaderboard-entry-row__rank">
        <span className="leaderboard-entry-row__cell-label">Rank</span>
        <strong data-testid="leaderboard-entry-rank">#{entry.rankPosition}</strong>
      </div>

      <div className="leaderboard-entry-row__player">
        <span className="leaderboard-entry-row__cell-label">Player</span>
        <strong data-testid="leaderboard-entry-name">{entry.playerName}</strong>
        {entry.isRequestingPlayer ? <span data-testid="leaderboard-entry-self">You</span> : null}
      </div>

      <div className="leaderboard-entry-row__elo">
        <span className="leaderboard-entry-row__cell-label">ELO</span>
        <strong data-testid="leaderboard-entry-elo">{entry.currentElo}</strong>
      </div>

      <div className="leaderboard-entry-row__record">
        <span className="leaderboard-entry-row__cell-label">Record</span>
        <strong data-testid="leaderboard-entry-winloss">
          {entry.winCount}-{entry.lossCount}
        </strong>
      </div>
    </li>
  );
}
