/* Purpose: Verify UC-45 submission feedback store updates and subscriptions. */
import { describe, expect, it, vi } from 'vitest';
import { createSubmissionFeedbackStore } from './submissionFeedbackStore';

describe('submissionFeedbackStore', () => {
  it('stores realtime results and notifies listeners', () => {
    const store = createSubmissionFeedbackStore();
    const listener = vi.fn();
    store.subscribe(listener);

    const payload = {
      stateChanged: false,
      submissionId: 'submission-1',
      turnAdvanced: false,
      validationStatus: 'rejected' as const
    };

    store.applyRealtimeResult(payload);

    expect(store.getState().latestResult).toEqual(payload);
    expect(store.getState().resultsBySubmissionId['submission-1']).toEqual(payload);
    expect(listener).toHaveBeenCalled();
  });

  it('submits and records results', async () => {
    const store = createSubmissionFeedbackStore({
      submit: async () => ({
        stateChanged: true,
        submissionId: 'submission-2',
        turnAdvanced: true,
        validationStatus: 'accepted'
      })
    });

    const result = await store.submit('match-1', {});

    expect(result.validationStatus).toBe('accepted');
    expect(store.getState().latestResult?.submissionId).toBe('submission-2');
  });

  it('uses default submit implementation when none is provided', async () => {
    const store = createSubmissionFeedbackStore();
    const result = await store.submit('match-1', {});
    expect(result.validationStatus).toBe('rejected');
    expect(store.getState().latestResult?.submissionId).toBe('submission-unavailable');
  });

  it('unsubscribes listeners returned from subscribe', () => {
    const store = createSubmissionFeedbackStore();
    const listener = vi.fn();

    const unsubscribe = store.subscribe(listener);
    unsubscribe();

    store.applyRealtimeResult({
      stateChanged: false,
      submissionId: 'submission-3',
      turnAdvanced: false,
      validationStatus: 'rejected'
    });

    expect(listener).not.toHaveBeenCalled();
  });
});
