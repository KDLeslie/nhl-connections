/* Purpose: Verify match rating outcome state transitions and messaging. */
import { describe, expect, it, vi } from 'vitest';
import type { MatchRatingOutcomeResult } from '../../services/competitiveRating/matchRatingOutcomeApiClient';
import { createMatchRatingOutcomeStore } from './matchRatingOutcomeState';

const sessionContext = { playerType: 'registered_user' as const, sessionId: 'session-1' };

describe('matchRatingOutcomeState', () => {
  it('maps finalized outcomes into view state', async () => {
    const store = createMatchRatingOutcomeStore({
      load: async () => ({
        kind: 'finalized',
        matchId: 'match-final',
        messageCode: 'NONE',
        outcomeStatus: 'finalized',
        pendingReason: 'none',
        policyLabel: 'standard',
        ratingDelta: 18,
        updatedEloRating: 1518,
        visibleScope: 'self_only'
      })
    });

    const state = await store.loadOutcome({
      matchId: 'match-final',
      sessionContext
    });

    expect(state.status).toBe('finalized');
    expect(state.message).toBeNull();
    expect(state.ratingDelta).toBe(18);
    expect(state.updatedEloRating).toBe(1518);
  });

  it('maps pending, under-review, access-denied, and not-found messages', async () => {
    const load = vi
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
        kind: 'pending',
        matchId: 'match-pending-missing',
        messageCode: 'RATING_PENDING',
        outcomeStatus: 'pending',
        pendingReason: 'missing_rating_state',
        policyLabel: 'none',
        visibleScope: 'self_only'
      })
      .mockResolvedValueOnce({
        kind: 'pending',
        matchId: 'match-pending-retry',
        messageCode: 'RATING_PENDING',
        outcomeStatus: 'pending',
        pendingReason: 'persistence_retry',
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
      })
      .mockResolvedValueOnce({
        kind: 'access_denied',
        errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
        message: 'Access denied.'
      })
      .mockResolvedValueOnce({
        kind: 'not_found',
        errorCode: 'MATCH_RATING_OUTCOME_NOT_FOUND',
        message: 'Missing.'
      });

    const store = createMatchRatingOutcomeStore({ load });

    const pendingState = await store.loadOutcome({ matchId: 'match-pending', sessionContext });
    expect(pendingState.status).toBe('pending');
    expect(pendingState.message).toMatch(/queued/i);

    const missingState = await store.loadOutcome({ matchId: 'match-pending-missing', sessionContext });
    expect(missingState.message).toMatch(/on hold/i);

    const retryState = await store.loadOutcome({ matchId: 'match-pending-retry', sessionContext });
    expect(retryState.message).toMatch(/retry/i);

    const reviewState = await store.loadOutcome({ matchId: 'match-review', sessionContext });
    expect(reviewState.status).toBe('under_adjudication');
    expect(reviewState.message).toMatch(/under review/i);

    const deniedState = await store.loadOutcome({ matchId: 'match-denied', sessionContext });
    expect(deniedState.status).toBe('access_denied');
    expect(deniedState.message).toBe('Access denied.');

    const notFoundState = await store.loadOutcome({ matchId: 'match-missing', sessionContext });
    expect(notFoundState.status).toBe('not_found');
    expect(notFoundState.message).toBe('Missing.');
  });

  it('uses default pending messaging for unknown pending reasons', async () => {
    const invalidPendingReason = 'unexpected_reason' as unknown as 'processing_not_started';
    const store = createMatchRatingOutcomeStore({
      load: async () =>
        ({
          kind: 'pending',
          matchId: 'match-pending-default',
          messageCode: 'RATING_PENDING',
          outcomeStatus: 'pending',
          pendingReason: invalidPendingReason,
          policyLabel: 'none',
          visibleScope: 'self_only'
        }) as unknown as MatchRatingOutcomeResult
    });

    const state = await store.loadOutcome({
      matchId: 'match-pending-default',
      sessionContext
    });

    expect(state.status).toBe('pending');
    expect(state.message).toMatch(/pending\./i);
  });

  it('falls back to error state for unknown result kinds and thrown errors', async () => {
    const store = createMatchRatingOutcomeStore({
      load: async () => ({ kind: 'mystery' } as unknown as MatchRatingOutcomeResult)
    });

    const unknownState = await store.loadOutcome({
      matchId: 'match-mystery',
      sessionContext
    });
    expect(unknownState.status).toBe('error');
    expect(unknownState.message).toMatch(/could not be loaded/i);

    const failingStore = createMatchRatingOutcomeStore({
      load: async () => {
        throw new Error('boom');
      }
    });

    const errorState = await failingStore.loadOutcome({
      matchId: 'match-error',
      sessionContext
    });
    expect(errorState.status).toBe('error');
    expect(errorState.message).toMatch(/could not be loaded/i);
  });
});
