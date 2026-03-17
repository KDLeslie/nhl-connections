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
      <span data-testid="leaderboard-entry-rank">#{entry.rankPosition}</span>
      <strong data-testid="leaderboard-entry-name">{entry.playerName}</strong>
      <span data-testid="leaderboard-entry-elo">ELO {entry.currentElo}</span>
      <span data-testid="leaderboard-entry-winloss">
        {entry.winCount}-{entry.lossCount}
      </span>
      {entry.isRequestingPlayer ? <span data-testid="leaderboard-entry-self">You</span> : null}
    </li>
  );
}
