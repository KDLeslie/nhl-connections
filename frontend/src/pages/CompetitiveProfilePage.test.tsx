/* Purpose: Verify competitive-profile page rendering for loading, available, and restricted rating states. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  createCompetitiveRatingStore,
  type CompetitiveRatingState
} from '../state/competitiveRating/competitiveRatingState';
import { CompetitiveProfilePage } from './CompetitiveProfilePage';

function createStaticStore(state: CompetitiveRatingState) {
  return {
    getState: () => state,
    loadForContext: async () => state,
    subscribe: () => () => undefined
  } as ReturnType<typeof createCompetitiveRatingStore>;
}

describe('CompetitiveProfilePage', () => {
  it('renders available rating badges for registered players', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: true,
        eloRating: 1288,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        messageCode: 'NONE',
        requestedContext: 'competitive_profile',
        status: 'existing_rating'
      }),
      read: async () => ({
        eloRating: 1288,
        initializedAt: '2026-03-16T00:00:00.000Z',
        kind: 'available',
        lastRetrievedAt: '2026-03-16T00:00:01.000Z',
        visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
      })
    });

    render(
      <CompetitiveProfilePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-1'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByText('Competitive Profile Rating')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-value')).toHaveTextContent('1288');
  });

  it('renders account-required warnings for guest-restricted responses', async () => {
    const store = createCompetitiveRatingStore({
      ensure: async () => ({
        contextAccessAllowed: false,
        kind: 'guest_restricted',
        message: 'Create an account to unlock persistent ranked tracking.',
        messageCode: 'ACCOUNT_REQUIRED',
        requestedContext: 'competitive_profile',
        status: 'guest_restricted'
      }),
      read: async () => ({
        errorCode: 'COMPETITIVE_RATING_ACCOUNT_REQUIRED',
        kind: 'access_denied',
        message: 'Denied'
      })
    });

    render(
      <CompetitiveProfilePage
        sessionContext={{
          guestSessionId: 'guest-1',
          playerType: 'guest_user'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    });
    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
  });

  it('shows loading then idle/access-denied transitions for missing sessions', async () => {
    render(<CompetitiveProfilePage sessionContext={null} />);

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-warning')).toBeInTheDocument();
    });
    expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
      'Log in or create an account to load competitive rating data.'
    );
  });

  it('defaults badge mode to existing-rating when available state omits ensure status', async () => {
    const store = createStaticStore({
      context: 'competitive_profile',
      contextAccessAllowed: true,
      eloRating: 1304,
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
      <CompetitiveProfilePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-profile-static'
        }}
        store={store}
      />
    );

    await waitFor(() => {
      expect(screen.getByTestId('competitive-rating-badge')).toBeInTheDocument();
    });
    expect(screen.getByText('Current Competitive Rating')).toBeInTheDocument();
  });

  it('uses account-required warning code when messageCode indicates account requirement', () => {
    const store = createStaticStore({
      context: 'competitive_profile',
      contextAccessAllowed: false,
      eloRating: null,
      ensureStatus: null,
      initializedAt: null,
      lastRetrievedAt: null,
      message: 'Please create an account.',
      messageCode: 'ACCOUNT_REQUIRED',
      rankedEntryBlocked: false,
      reason: null,
      status: 'not_initialized'
    });

    render(
      <CompetitiveProfilePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-profile-account-required'
        }}
        store={store}
      />
    );

    expect(screen.getByText('Account Required for Ranked Tracking')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
      'Please create an account.'
    );
  });

  it('falls back to temporary-unavailable warning copy when a warning message is missing', () => {
    const store = createStaticStore({
      context: 'competitive_profile',
      contextAccessAllowed: false,
      eloRating: null,
      ensureStatus: null,
      initializedAt: null,
      lastRetrievedAt: null,
      message: null,
      messageCode: null,
      rankedEntryBlocked: false,
      reason: 'storage_unavailable',
      status: 'temporary_unavailable'
    });

    render(
      <CompetitiveProfilePage
        sessionContext={{
          playerType: 'registered_user',
          sessionId: 'session-profile-unavailable'
        }}
        store={store}
      />
    );

    expect(screen.getByText('Competitive Rating Temporarily Unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('competitive-rating-warning-message')).toHaveTextContent(
      'Competitive rating is not yet available in this context. Trigger ensure to continue.'
    );
  });
});
