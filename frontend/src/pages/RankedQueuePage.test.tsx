/* Purpose: Verify ranked-queue page behavior for available ratings and blocked warning states. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';
import { RankedQueuePage } from './RankedQueuePage';

function createStaticStore(state: CompetitiveRatingState) {
  return {
    getState: () => state,
    loadForContext: async () => state,
    subscribe: () => () => undefined
  } as ReturnType<typeof createCompetitiveRatingStore>;
}

describe('RankedQueuePage', () => {
  it('enables queue entry when rating is available', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: true,
        eloRating: 1401,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        messageCode: 'NONE',
        requestedContext: 'ranked_queue',
        status: 'existing_rating'
      }),
      read: async () => ({
        eloRating: 1401,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        lastRetrievedAt: '2026-03-16T00:00:01.000Z',
        visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
      })
    });

    render(
      <RankedQueuePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-queue'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Enter Ranked Queue' })).toBeEnabled();
  });

  it('keeps queue entry blocked and shows temporary-unavailable warnings', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: false,
        kind: 'temporary_unavailable',
        message: 'Competitive rating is temporarily unavailable while storage recovers.',
        messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
        rankedEntryBlocked: true,
        reason: 'storage_unavailable',
        requestedContext: 'ranked_queue',
        retryable: true,
        status: 'temporary_unavailable'
      }),
      read: async () => ({
        errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
        kind: 'temporary_unavailable',
        message: 'Unavailable',
        reason: 'storage_unavailable',
        retryable: true
      })
    });

    render(
      <RankedQueuePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-queue'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
        'temporarily unavailable while storage recovers'
      );
    });
    expect(screen.getByRole('button', { name: 'Ranked Queue Unavailable' })).toBeDisabled();
    expect(screen.getByTestId('competitive-rating-warning-blocked')).toBeInTheDocument();
  });

  it('shows account-required messaging when no session context is available', async () => {
    render(<RankedQueuePage sessionContext={null} />);

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Ranked Queue Unavailable' })).toBeDisabled();
    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
  });

  it('defaults badge mode to existing-rating when available state omits ensure status', async () => {
    const store = createStaticStore({
      context: 'ranked_queue',
      contextAccessAllowed: true,
      eloRating: 1410,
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
      <RankedQueuePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-queue-static'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByText('Current Competitive Rating')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enter Ranked Queue' })).toBeEnabled();
  });
});
