/* Purpose: Verify available-state competitive-rating badge variants for first-time and returning players. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CompetitiveRatingBadge } from './CompetitiveRatingBadge';

describe('CompetitiveRatingBadge', () => {
  it('renders the returning-player badge variant', () => {
    render(
      <CompetitiveRatingBadge
        context="competitive_profile"
        eloRating={1342}
        initializedAt="2026-03-16T00:00:00.000Z"
      />
    );

    expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    expect(screen.getByText('Current Competitive Rating')).toBeInTheDocument();
    expect(screen.getByText('Competitive Profile')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-value')).toHaveTextContent('1342');
  });

  it('renders the baseline-created variant for active match context', () => {
    render(
      <CompetitiveRatingBadge
        context="ranked_match"
        eloRating={1000}
        initializedAt="2026-03-16T00:00:00.000Z"
        mode="baseline_created"
      />
    );

    expect(screen.getByText('Baseline Rating Created')).toBeInTheDocument();
    expect(screen.getByText('Active Ranked Match')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-value')).toHaveTextContent('1000');
    expect(screen.getByTestId('competitive-rating-initialized')).toHaveTextContent('Initialized');
  });
});
