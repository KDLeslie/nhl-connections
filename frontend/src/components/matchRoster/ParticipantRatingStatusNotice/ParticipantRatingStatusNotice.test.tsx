/* Purpose: Verify participant-rating status notices cover loading, restricted, temporary, retry, denial, and null-render states. */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ParticipantRatingStatusNotice } from './ParticipantRatingStatusNotice';

describe('ParticipantRatingStatusNotice', () => {
  it('renders the loading notice', () => {
    render(<ParticipantRatingStatusNotice panelState="loading" />);

    expect(screen.getByTestId('participant-rating-status-loading')).toHaveTextContent(
      'Loading current participant ratings...'
    );
  });

  it('renders the restricted notice for hidden-rating views', () => {
    render(
      <ParticipantRatingStatusNotice
        panelState="loaded"
        visibilityPolicy="restricted_rating_hidden"
      />
    );

    expect(screen.getByTestId('participant-rating-status-restricted')).toHaveTextContent(
      'Exact opponent ELO is hidden in this match mode.'
    );
  });

  it('renders temporary notice copy, auto-retry timing, and manual retry actions', async () => {
    const onManualRetry = vi.fn();

    render(
      <ParticipantRatingStatusNotice
        manualRetryAvailable
        message="Some participant ratings are temporarily unavailable. We will keep retrying."
        nextAutoRetrySeconds={5}
        onManualRetry={onManualRetry}
        panelState="partial_success"
      />
    );

    expect(screen.getByTestId('participant-rating-status-temporary')).toHaveTextContent(
      'Some participant ratings are temporarily unavailable'
    );
    expect(screen.getByTestId('participant-rating-status-auto-retry')).toHaveTextContent('5s');

    await userEvent.click(screen.getByTestId('participant-rating-status-manual-retry'));
    expect(onManualRetry).toHaveBeenCalledTimes(1);
  });

  it('renders default temporary-unavailable copy when retry timing and manual retry are absent', () => {
    render(<ParticipantRatingStatusNotice panelState="temporary_unavailable" />);

    expect(screen.getByTestId('participant-rating-status-temporary')).toHaveTextContent(
      'Participant ratings are temporarily unavailable. We will keep retrying.'
    );
    expect(screen.queryByTestId('participant-rating-status-auto-retry')).not.toBeInTheDocument();
    expect(screen.queryByTestId('participant-rating-status-manual-retry')).not.toBeInTheDocument();
  });

  it('renders the default partial-success recovery copy when no custom message is provided', () => {
    render(<ParticipantRatingStatusNotice panelState="partial_success" />);

    expect(screen.getByTestId('participant-rating-status-temporary')).toHaveTextContent(
      'Some participant ratings are temporarily unavailable. We will keep retrying.'
    );
  });

  it('renders access-denied copy and hides retry controls when they are unavailable', () => {
    render(
      <ParticipantRatingStatusNotice
        panelState="access_denied"
        visibilityPolicy={null}
      />
    );

    expect(screen.getByTestId('participant-rating-status-access-denied')).toHaveTextContent(
      'Participant ratings are unavailable for this match view.'
    );
    expect(screen.queryByTestId('participant-rating-status-manual-retry')).not.toBeInTheDocument();
  });

  it('returns null when no roster-level notice should be visible', () => {
    const { container } = render(
      <ParticipantRatingStatusNotice
        panelState="loaded"
        visibilityPolicy="ranked_exact_display"
      />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
