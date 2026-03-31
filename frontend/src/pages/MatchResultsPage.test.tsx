/* Purpose: Verify MatchResultsPage renders finalized rating outcomes. */
import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { MatchResultsPage } from './MatchResultsPage';
import type { ProfileSessionContext } from '../services/profileApiClient';
import { createMatchRatingOutcomeStore } from '../state/competitiveRating/matchRatingOutcomeState';
import type { MatchRatingOutcomeResult } from '../services/competitiveRating/matchRatingOutcomeApiClient';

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

  it('renders pending and under-review outcomes', async () => {
    const load: (params: {
      matchId: string;
      sessionContext: ProfileSessionContext;
    }) => Promise<MatchRatingOutcomeResult> = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'pending',
        matchId: 'match-pending',
        messageCode: 'RATING_PENDING',
        outcomeStatus: 'pending',
        pendingReason: 'processing_not_started',
        policyLabel: 'none',
        visibleScope: 'self_only'
      })
      .mockResolvedValueOnce({
        kind: 'under_adjudication',
        matchId: 'match-review',
        messageCode: 'RATING_UNDER_REVIEW',
        outcomeStatus: 'under_adjudication',
        pendingReason: 'adjudication_hold',
        policyLabel: 'none',
        visibleScope: 'self_only'
      });

    const pendingStore = createMatchRatingOutcomeStore({ load });

    render(
      <MatchResultsPage
        matchId="match-pending"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-pending' }}
        store={pendingStore}
      />
    );

    expect(await screen.findByTestId('rating-pending-status')).toBeInTheDocument();

    cleanup();

    render(
      <MatchResultsPage
        matchId="match-review"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-review' }}
        store={pendingStore}
      />
    );

    expect(await screen.findByTestId('rating-pending-status')).toBeInTheDocument();
  });

  it('renders error and idle states when outcomes are unavailable', async () => {
    const store = createMatchRatingOutcomeStore({
      load: async () => ({
        kind: 'access_denied',
        errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
        message: 'Access denied.'
      })
    });

    render(
      <MatchResultsPage
        matchId="match-denied"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-denied' }}
        store={store}
      />
    );

    expect(await screen.findByTestId('match-results-error')).toBeInTheDocument();

    cleanup();

    render(<MatchResultsPage matchId={null} sessionContext={null} store={store} />);
    expect(screen.getByTestId('match-results-idle')).toBeInTheDocument();
  });

  it('shows a loading state while fetching outcomes', async () => {
    let resolveLoad: ((value: MatchRatingOutcomeResult) => void) | undefined;
    const load: (params: {
      matchId: string;
      sessionContext: ProfileSessionContext;
    }) => Promise<MatchRatingOutcomeResult> = vi.fn().mockImplementation(
      () =>
        new Promise<MatchRatingOutcomeResult>((resolve) => {
          resolveLoad = resolve;
        })
    );
    const store = createMatchRatingOutcomeStore({ load });

    render(
      <MatchResultsPage
        matchId="match-loading"
        sessionContext={{ playerType: 'registered_user', sessionId: 'session-loading' }}
        store={store}
      />
    );

    expect(await screen.findByTestId('match-results-loading')).toBeInTheDocument();

    resolveLoad?.({
      kind: 'pending',
      matchId: 'match-loading',
      messageCode: 'RATING_PENDING',
      outcomeStatus: 'pending',
      pendingReason: 'processing_not_started',
      policyLabel: 'none',
      visibleScope: 'self_only'
    });
  });
});
