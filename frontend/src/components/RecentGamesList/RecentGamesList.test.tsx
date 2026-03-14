/* Purpose: Verify the recent-games list renders populated, empty, and unavailable profile states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RecentGamesList } from './RecentGamesList';

describe('RecentGamesList', () => {
  it('renders recent games in their fixed order', () => {
    render(
      <RecentGamesList
        games={[
          {
            gameId: 'game-1',
            opponentLabel: 'Opponent 1',
            outcome: 'win',
            playedAt: '2026-03-14T12:00:00.000Z'
          }
        ]}
      />
    );

    expect(screen.getByTestId('recent-games-list')).toBeInTheDocument();
    expect(screen.getByText('Opponent 1')).toBeInTheDocument();
  });

  it('renders the empty state when no recent games are present', () => {
    render(<RecentGamesList games={[]} />);

    expect(screen.getByTestId('recent-games-empty')).toBeInTheDocument();
  });

  it('renders the unavailable state when recent games are missing', () => {
    render(<RecentGamesList missing />);

    expect(screen.getByTestId('recent-games-unavailable')).toBeInTheDocument();
  });
});
