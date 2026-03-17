/* Purpose: Verify warning-state messaging for temporary-unavailable and account-required flows. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CompetitiveRatingWarning } from './CompetitiveRatingWarning';

describe('CompetitiveRatingWarning', () => {
  it('renders account-required messaging without ranked block copy', () => {
    render(
      <CompetitiveRatingWarning
        code="account_required"
        message="Create an account to unlock persistent ranked tracking."
      />
    );

    expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
      'Create an account to unlock persistent ranked tracking.'
    );
    expect(screen.getByTestId('competitive-rating-warning-profile')).toBeInTheDocument();
  });

  it('renders temporary-unavailable messaging with ranked-entry blocking copy', () => {
    render(
      <CompetitiveRatingWarning
        code="temporary_unavailable"
        message="Competitive rating is temporarily unavailable while storage recovers."
        rankedEntryBlocked
      />
    );

    expect(screen.getByText('Competitive Rating Temporarily Unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-warning-blocked')).toBeInTheDocument();
    expect(screen.queryByTestId('competitive-rating-warning-profile')).not.toBeInTheDocument();
  });
});
