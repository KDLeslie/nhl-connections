/* Purpose: Verify match page competitive-rating visibility and ranked-start gating behavior. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';
import { MatchPage } from './MatchPage';

function createStaticStore(state: CompetitiveRatingState) {
  return {
    getState: () => state,
    loadForContext: async () => state,
    subscribe: () => () => undefined
  } as ReturnType<typeof createCompetitiveRatingStore>;
}

describe('MatchPage', () => {
  it('enables ranked match start when a rating is available', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: true,
        eloRating: 1502,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        messageCode: 'NONE',
        requestedContext: 'ranked_match',
        status: 'existing_rating'
      }),
      read: async () => ({
        eloRating: 1502,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        lastRetrievedAt: '2026-03-16T00:00:01.000Z',
        visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
      })
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Start Ranked Match' })).toBeEnabled();
  });

  it('shows blocked warnings and disables ranked match start for temporary unavailability', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: false,
        kind: 'temporary_unavailable',
        message: 'Competitive rating is temporarily unavailable while your existing record is repaired.',
        messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
        rankedEntryBlocked: true,
        reason: 'existing_record_invalid',
        requestedContext: 'ranked_match',
        retryable: true,
        status: 'temporary_unavailable'
      }),
      read: async () => ({
        errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
        kind: 'temporary_unavailable',
        message: 'Unavailable',
        reason: 'existing_record_invalid',
        retryable: true
      })
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
        'temporarily unavailable while your existing record is repaired'
      );
    });
    expect(screen.getByRole('button', { name: 'Ranked Match Unavailable' })).toBeDisabled();
    expect(screen.getByTestId('competitive-rating-warning-blocked')).toBeInTheDocument();
  });

  it('shows account-required warning when no session is available', async () => {
    render(<MatchPage sessionContext={null} />);

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    });
    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ranked Match Unavailable' })).toBeDisabled();
  });

  it('defaults badge mode to existing-rating when available state omits ensure status', async () => {
    const store = createStaticStore({
      context: 'ranked_match',
      contextAccessAllowed: true,
      eloRating: 1508,
      ensureStatus: null,
      initializedAt: '2026-03-16T00:00:00.000Z',
      lastRetrievedAt: '2026-03-16T00:00:01.000Z',
      message: null,
      messageCode: 'NONE',
      rankedEntryBlocked: false,
      reason: null,
      status: 'available'
    });

    render(
      <MatchPage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-match-static'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByText('Current Competitive Rating')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Ranked Match' })).toBeEnabled();
  });
});
