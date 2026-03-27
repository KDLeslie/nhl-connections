/* Purpose: Verify UC-44 submissionApi forwards session headers for retry-status and cancel routes. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cancelSubmission,
  getSubmissionRetryStatus
} from './submissionApi';

describe('submissionApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses registered-user headers for retry-status and cancel requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            boundaryInclusiveMs: 30_000,
            manualRetryRequired: false,
            manualRetryStartsWhenElapsedMsGt: 30_000,
            retryWindowRemainingMs: 5_000,
            retryWindowRemainingSeconds: 5,
            submissionId: 'submission-1',
            validationStatus: 'retrying'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stateChanged: false,
            submissionId: 'submission-1',
            validationPerformed: false,
            validationStatus: 'canceled'
          }),
          { status: 200 }
        )
      );

    await getSubmissionRetryStatus('match-1', 'submission-1', {
      participantId: 'participant-1',
      playerType: 'registered_user',
      sessionId: 'session-1'
    });
    await cancelSubmission('match-1', 'submission-1', {
      participantId: 'participant-1',
      playerType: 'registered_user',
      sessionId: 'session-1'
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-1/submissions/submission-1/retry-status',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        }),
        method: 'GET'
      })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-1/submissions/submission-1/cancel',
      expect.objectContaining({
        headers: expect.objectContaining({
          'content-type': 'application/json',
          'x-match-participant-id': 'participant-1',
          'x-session-id': 'session-1'
        }),
        method: 'POST'
      })
    );
  });

  it('uses guest-user headers for retry-status and cancel requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            boundaryInclusiveMs: 30_000,
            manualRetryRequired: false,
            manualRetryStartsWhenElapsedMsGt: 30_000,
            retryWindowRemainingMs: 5_000,
            retryWindowRemainingSeconds: 5,
            submissionId: 'submission-guest',
            validationStatus: 'retrying'
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stateChanged: false,
            submissionId: 'submission-guest',
            validationPerformed: false,
            validationStatus: 'canceled'
          }),
          { status: 200 }
        )
      );

    await getSubmissionRetryStatus('match-guest', 'submission-guest', {
      guestSessionId: 'guest-session-1',
      participantId: 'participant-guest',
      playerType: 'guest_user'
    });
    await cancelSubmission('match-guest', 'submission-guest', {
      guestSessionId: 'guest-session-1',
      participantId: 'participant-guest',
      playerType: 'guest_user'
    });

    expect(fetchSpy).toHaveBeenNthCalledWith(
      1,
      '/api/matches/match-guest/submissions/submission-guest/retry-status',
      expect.objectContaining({
        headers: expect.objectContaining({
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'participant-guest',
          'x-player-role': 'guest_user'
        }),
        method: 'GET'
      })
    );
    expect(fetchSpy).toHaveBeenNthCalledWith(
      2,
      '/api/matches/match-guest/submissions/submission-guest/cancel',
      expect.objectContaining({
        headers: expect.objectContaining({
          'content-type': 'application/json',
          'x-guest-session-id': 'guest-session-1',
          'x-match-participant-id': 'participant-guest',
          'x-player-role': 'guest_user'
        }),
        method: 'POST'
      })
    );
  });
});
