/* Purpose: Render canonical loading, exact-rating, provisional, hidden, and unavailable participant-rating badges for UC-027 roster surfaces. */
import React from 'react';
import type { MatchParticipantRatingItem } from '../../../services/matchParticipantRatings/matchParticipantRatingsApiClient';

export interface ParticipantRatingBadgeProps {
  isLoading?: boolean;
  participantRating?: Pick<
    MatchParticipantRatingItem,
    'exactEloRating' | 'participantId' | 'policyReason' | 'ratingState' | 'stateLabelKey'
  > | null;
}

const participantRatingLabelCopy: Record<MatchParticipantRatingItem['stateLabelKey'], string> = {
  EXACT_RATING: 'Exact ELO',
  PROVISIONAL_OR_UNRATED: 'Provisional or unrated',
  RATING_HIDDEN: 'Rating hidden',
  RATING_TEMPORARILY_UNAVAILABLE: 'Rating temporarily unavailable'
};

/**
 * Render one compact participant-rating badge without exposing stale or policy-forbidden values.
 */
export function ParticipantRatingBadge({
  isLoading = false,
  participantRating = null
}: ParticipantRatingBadgeProps) {
  if (isLoading || !participantRating) {
    return (
      <span data-testid="participant-rating-badge-loading">
        <span>Loading rating...</span>
      </span>
    );
  }

  if (participantRating.ratingState === 'exact_rating') {
    return (
      <span
        data-testid="participant-rating-badge-exact-rating"
        data-rating-state={participantRating.ratingState}
      >
        <span>{participantRatingLabelCopy[participantRating.stateLabelKey]}</span>{' '}
        <strong data-testid="participant-rating-badge-value">
          {participantRating.exactEloRating}
        </strong>
      </span>
    );
  }

  if (participantRating.ratingState === 'provisional_unrated') {
    return (
      <span
        data-testid="participant-rating-badge-provisional-unrated"
        data-rating-state={participantRating.ratingState}
      >
        {participantRatingLabelCopy[participantRating.stateLabelKey]}
      </span>
    );
  }

  if (participantRating.ratingState === 'rating_hidden') {
    return (
      <span
        data-testid="participant-rating-badge-rating-hidden"
        data-rating-state={participantRating.ratingState}
      >
        {participantRatingLabelCopy[participantRating.stateLabelKey]}
      </span>
    );
  }

  return (
    <span
      data-testid="participant-rating-badge-temporarily-unavailable"
      data-rating-state={participantRating.ratingState}
    >
      {participantRatingLabelCopy[participantRating.stateLabelKey]}
    </span>
  );
}
