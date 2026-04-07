/* Purpose: Document canonical participant-rating badge wording for loading, exact, provisional, hidden, and retryable-unavailable roster states. */
import type { Meta, StoryObj } from '@storybook/react';
import { ParticipantRatingBadge } from './ParticipantRatingBadge';

const meta = {
  component: ParticipantRatingBadge,
  title: 'MatchRoster/ParticipantRatingBadge'
} satisfies Meta<typeof ParticipantRatingBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Loading: Story = {
  args: {
    isLoading: true
  }
};

export const ExactRating: Story = {
  args: {
    participantRating: {
      exactEloRating: 1632,
      participantId: 'participant-story-exact',
      policyReason: 'exact_rating_display',
      ratingState: 'exact_rating',
      stateLabelKey: 'EXACT_RATING'
    }
  }
};

export const ProvisionalOrUnrated: Story = {
  args: {
    participantRating: {
      exactEloRating: null,
      participantId: 'participant-story-provisional',
      policyReason: 'no_established_rating',
      ratingState: 'provisional_unrated',
      stateLabelKey: 'PROVISIONAL_OR_UNRATED'
    }
  }
};

export const RatingHidden: Story = {
  args: {
    participantRating: {
      exactEloRating: null,
      participantId: 'participant-story-hidden',
      policyReason: 'privacy_restriction',
      ratingState: 'rating_hidden',
      stateLabelKey: 'RATING_HIDDEN'
    }
  }
};

export const TemporarilyUnavailable: Story = {
  args: {
    participantRating: {
      exactEloRating: null,
      participantId: 'participant-story-unavailable',
      policyReason: 'retrieval_temporarily_unavailable',
      ratingState: 'temporarily_unavailable',
      stateLabelKey: 'RATING_TEMPORARILY_UNAVAILABLE'
    }
  }
};
