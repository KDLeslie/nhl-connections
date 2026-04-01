/* Purpose: Verify PostMatchRatingOutcome renders finalized rating details. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { PostMatchRatingOutcome } from './PostMatchRatingOutcome';

describe('PostMatchRatingOutcome', () => {
  it('renders the rating delta, updated ELO, and policy label', () => {
    render(
      <PostMatchRatingOutcome
        headline="Finalized Rating"
        policyLabel="standard"
        ratingDelta={12}
        updatedEloRating={1512}
      />
    );

    expect(screen.getByText('Finalized Rating')).toBeInTheDocument();
    expect(screen.getByTestId('post-match-rating-policy')).toHaveTextContent('Standard Rating Update');
    expect(screen.getByTestId('post-match-rating-delta')).toHaveTextContent('+12');
    expect(screen.getByTestId('post-match-rating-total')).toHaveTextContent('1512');
  });

  it('renders provisional policy wording for provisional updates', () => {
    render(
      <PostMatchRatingOutcome
        policyLabel="provisional"
        ratingDelta={-8}
        updatedEloRating={992}
      />
    );

    expect(screen.getByTestId('post-match-rating-policy')).toHaveTextContent('Provisional Rating Update');
    expect(screen.getByTestId('post-match-rating-delta')).toHaveTextContent('-8');
  });
});
