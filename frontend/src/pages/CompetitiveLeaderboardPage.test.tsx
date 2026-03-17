/* Purpose: Verify the UC-29 page wrapper renders leaderboard content and local access guidance. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CompetitiveLeaderboardPage } from './CompetitiveLeaderboardPage';

describe('CompetitiveLeaderboardPage', () => {
  it('renders the page shell and embedded leaderboard surface', async () => {
    render(<CompetitiveLeaderboardPage />);

    expect(screen.getByTestId('competitive-leaderboard-page')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Competitive Leaderboard' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('competitive-leaderboard-access-denied')).toBeInTheDocument();
    });
  });
});
