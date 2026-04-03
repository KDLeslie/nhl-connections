/* Purpose: Verify participant-rating badges render canonical loading, exact, provisional, hidden, and unavailable states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ParticipantRatingBadge } from './ParticipantRatingBadge';

describe('ParticipantRatingBadge', () => {
  it('renders the loading badge state while the current roster request is unresolved', () => {
    render(<ParticipantRatingBadge isLoading />);

    expect(screen.getByTestId('participant-rating-badge-loading')).toHaveTextContent(
      'Loading rating...'
    );
  });

  it('renders the exact-rating badge variant', () => {
    render(
      <ParticipantRatingBadge
        participantRating={{
          exactEloRating: 1632,
          participantId: 'participant-2',
          policyReason: 'exact_rating_display',
          ratingState: 'exact_rating',
          stateLabelKey: 'EXACT_RATING'
        }}
      />
    );

    expect(screen.getByTestId('participant-rating-badge-exact-rating')).toHaveTextContent(
      'Exact ELO'
    );
    expect(screen.getByTestId('participant-rating-badge-value')).toHaveTextContent('1632');
  });

  it('renders the provisional-or-unrated badge variant', () => {
    render(
      <ParticipantRatingBadge
        participantRating={{
          exactEloRating: null,
          participantId: 'participant-3',
          policyReason: 'no_established_rating',
          ratingState: 'provisional_unrated',
          stateLabelKey: 'PROVISIONAL_OR_UNRATED'
        }}
      />
    );

    expect(screen.getByTestId('participant-rating-badge-provisional-unrated')).toHaveTextContent(
      'Provisional or unrated'
    );
  });

  it('renders the rating-hidden badge variant', () => {
    render(
      <ParticipantRatingBadge
        participantRating={{
          exactEloRating: null,
          participantId: 'participant-4',
          policyReason: 'privacy_restriction',
          ratingState: 'rating_hidden',
          stateLabelKey: 'RATING_HIDDEN'
        }}
      />
    );

    expect(screen.getByTestId('participant-rating-badge-rating-hidden')).toHaveTextContent(
      'Rating hidden'
    );
  });

  it('renders the temporarily-unavailable badge variant', () => {
    render(
      <ParticipantRatingBadge
        participantRating={{
          exactEloRating: null,
          participantId: 'participant-5',
          policyReason: 'retrieval_temporarily_unavailable',
          ratingState: 'temporarily_unavailable',
          stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE'
        }}
      />
    );

    expect(
      screen.getByTestId('participant-rating-badge-temporarily-unavailable')
    ).toHaveTextContent('Rating temporarily unavailable');
  });
});
