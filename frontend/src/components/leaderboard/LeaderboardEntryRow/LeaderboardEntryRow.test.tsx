/* Purpose: Verify leaderboard row rendering for standard and requesting-player variants. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LeaderboardEntryRow } from './LeaderboardEntryRow';

describe('LeaderboardEntryRow', () => {
  it('renders rank, player name, ELO, and win-loss fields', () => {
    render(
      <LeaderboardEntryRow
        entry={{
          currentElo: 1500,
          isRequestingPlayer: false,
          lossCount: 3,
          playerId: 'account-1',
          playerName: 'player-one',
          rankPosition: 1,
          winCount: 9
        }}
      />
    );

    expect(screen.getByTestId('leaderboard-entry-rank')).toHaveTextContent('#1');
    expect(screen.getByTestId('leaderboard-entry-name')).toHaveTextContent('player-one');
    expect(screen.getByTestId('leaderboard-entry-elo')).toHaveTextContent('ELO 1500');
    expect(screen.getByTestId('leaderboard-entry-winloss')).toHaveTextContent('9-3');
    expect(screen.queryByTestId('leaderboard-entry-self')).not.toBeInTheDocument();
  });

  it('renders requesting-player indicator when the row belongs to the viewer', () => {
    render(
      <LeaderboardEntryRow
        entry={{
          currentElo: 1488,
          isRequestingPlayer: true,
          lossCount: 5,
          playerId: 'account-self',
          playerName: 'self-player',
          rankPosition: 4,
          winCount: 7
        }}
      />
    );

    expect(screen.getByTestId('leaderboard-entry-self')).toHaveTextContent('You');
  });
});
