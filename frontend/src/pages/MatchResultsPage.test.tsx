/* Purpose: Verify MatchResultsPage renders finalized rating outcomes. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MatchResultsPage } from './MatchResultsPage';
import { createMatchRatingOutcomeStore } from '../state/competitiveRating/matchRatingOutcomeState';

describe('MatchResultsPage', () => {
  it('renders a finalized rating outcome when loaded', async () => {
    const store = createMatchRatingOutcomeStore({
      load: async () => ({
        kind: 'finalized',
        matchId: 'match-26',
        messageCode: 'NONE',
        outcomeStatus: 'finalized',
        pendingReason: 'none',
        policyLabel: 'standard',
        ratingDelta: 12,
        updatedEloRating: 1512,
        visibleScope: 'self_only'
      })
    });

    render(
      <MatchResultsPage
        matchId="match-26"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-26' }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-match-rating-outcome')).toBeInTheDocument();
    });
    expect(screen.getByTestId('post-match-rating-delta')).toHaveTextContent('+12');
    expect(screen.getByTestId('post-match-rating-total')).toHaveTextContent('1512');
  });

  it('renders provisional labeling when the outcome is provisional', async () => {
    const store = createMatchRatingOutcomeStore({
      load: async () => ({
        kind: 'finalized',
        matchId: 'match-26-provisional',
        messageCode: 'NONE',
        outcomeStatus: 'finalized',
        pendingReason: 'none',
        policyLabel: 'provisional',
        ratingDelta: -6,
        updatedEloRating: 994,
        visibleScope: 'self_only'
      })
    });

    render(
      <MatchResultsPage
        matchId="match-26-provisional"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-26-provisional' }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('post-match-rating-outcome')).toBeInTheDocument();
    });
    expect(screen.getByTestId('post-match-rating-policy')).toHaveTextContent('Provisional Rating Update');
  });
});
