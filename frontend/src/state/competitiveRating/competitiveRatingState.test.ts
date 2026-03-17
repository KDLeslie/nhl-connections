/* Purpose: Verify competitive-rating store transitions for available, warning, restricted, and error flows. */
import { describe, expect, it, vi } from 'vitest';
import { createCompetitiveRatingStore } from './competitiveRatingState';

describe('competitiveRatingState', () => {
  it('sets access-denied state when no session exists', async () => {
    const store = createCompetitiveRatingStore();

    const result = await store.loadForContext('ranked_queue', null);

    expect(result.status).toBe('access_denied');
    expect(result.rankedEntryBlocked).toBe(true);
    expect(result.contextAccessAllowed).toBe(false);
  });

  it('hydrates available state from ensure and retrieval results', async () => {
    const ensure = vi.fn().mockResolvedValue({
      contextAccessAllowed: true,
      eloRating: 1200,
      initializedAt: '2026-03-16T00:00:00.000Z',
      kind: 'available',
      messageCode: 'NONE',
      requestedContext: 'competitive_profile',
      status: 'baseline_created'
    });
    const read = vi.fn().mockResolvedValue({
      eloRating: 1210,
      initializedAt: '2026-03-16T00:00:00.000Z',
      kind: 'available',
      lastRetrievedAt: '2026-03-16T00:00:01.000Z',
      visibleContexts: ['competitive_profile', 'ranked_queue', 'ranked_match']
    });
    const listener = vi.fn();
    const store = createCompetitiveRatingStore({ ensure, read });
    const unsubscribe = store.subscribe(listener);

    const result = await store.loadForContext('competitive_profile', {
      playerType: 'registered_user',
      sessionId: 'session-1'
    });

    expect(result.status).toBe('available');
    expect(result.eloRating).toBe(1210);
    expect(result.lastRetrievedAt).toBe('2026-03-16T00:00:01.000Z');
    expect(result.ensureStatus).toBe('baseline_created');
    expect(listener).toHaveBeenCalled();

    unsubscribe();
  });

  it('maps retrieval temporary-unavailable and not-initialized branches after ensure success', async () => {
    const ensure = vi.fn().mockResolvedValue({
      contextAccessAllowed: true,
      eloRating: 1200,
      initializedAt: '2026-03-16T00:00:00.000Z',
      kind: 'available',
      messageCode: 'NONE',
      requestedContext: 'ranked_queue',
      status: 'existing_rating'
    });
    const read = vi
      .fn()
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
        kind: 'temporary_unavailable',
        message: 'Unavailable',
        reason: 'storage_unavailable',
        retryable: true
      })
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_RATING_NOT_INITIALIZED',
        kind: 'not_initialized',
        message: 'Call ensure',
        nextAction: 'call_ensure'
      })
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_RATING_ACCOUNT_REQUIRED',
        kind: 'access_denied',
        message: 'Denied'
      });
    const store = createCompetitiveRatingStore({ ensure, read });

    const temporary = await store.loadForContext('ranked_queue', {
      playerType: 'registered_user',
      sessionId: 'session-2'
    });
    const notInitialized = await store.loadForContext('ranked_match', {
      playerType: 'registered_user',
      sessionId: 'session-2'
    });
    const denied = await store.loadForContext('ranked_match', {
      playerType: 'registered_user',
      sessionId: 'session-2'
    });

    expect(temporary.status).toBe('temporary_unavailable');
    expect(temporary.reason).toBe('storage_unavailable');
    expect(temporary.rankedEntryBlocked).toBe(true);

    expect(notInitialized.status).toBe('not_initialized');
    expect(notInitialized.message).toBe('Call ensure');

    expect(denied.status).toBe('access_denied');
    expect(denied.contextAccessAllowed).toBe(false);
  });

  it('maps ensure guest-restricted, temporary-unavailable, access-denied, and thrown-error branches', async () => {
    const ensure = vi
      .fn()
      .mockResolvedValueOnce({
        contextAccessAllowed: false,
        kind: 'guest_restricted',
        message: 'Create account',
        messageCode: 'ACCOUNT_REQUIRED',
        requestedContext: 'competitive_profile',
        status: 'guest_restricted'
      })
      .mockResolvedValueOnce({
        contextAccessAllowed: false,
        kind: 'temporary_unavailable',
        message: 'Unavailable',
        messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE',
        rankedEntryBlocked: true,
        reason: 'existing_record_invalid',
        requestedContext: 'ranked_queue',
        retryable: true,
        status: 'temporary_unavailable'
      })
      .mockResolvedValueOnce({
        errorCode: 'COMPETITIVE_RATING_SESSION_INVALID',
        kind: 'access_denied',
        message: 'Invalid session'
      })
      .mockRejectedValueOnce(new Error('boom'));
    const store = createCompetitiveRatingStore({ ensure, read: vi.fn() });

    const guestRestricted = await store.loadForContext('competitive_profile', {
      guestSessionId: 'guest-1',
      playerType: 'guest_user'
    });
    const temporary = await store.loadForContext('ranked_queue', {
      playerType: 'registered_user',
      sessionId: 'session-3'
    });
    const denied = await store.loadForContext('ranked_match', {
      playerType: 'registered_user',
      sessionId: 'session-3'
    });
    const failed = await store.loadForContext('ranked_match', {
      playerType: 'registered_user',
      sessionId: 'session-3'
    });

    expect(guestRestricted.status).toBe('guest_restricted');
    expect(guestRestricted.messageCode).toBe('ACCOUNT_REQUIRED');

    expect(temporary.status).toBe('temporary_unavailable');
    expect(temporary.reason).toBe('existing_record_invalid');

    expect(denied.status).toBe('access_denied');
    expect(denied.message).toBe('Invalid session');

    expect(failed.status).toBe('access_denied');
    expect(failed.message).toMatch(/could not be loaded/i);
  });
});
