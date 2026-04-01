/* Purpose: Verify match rating outcome API client mapping across success and error branches. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson } from '../apiClient';
import { getMatchRatingOutcome } from './matchRatingOutcomeApiClient';

vi.mock('../apiClient', () => ({
  getJson: vi.fn()
}));

describe('matchRatingOutcomeApiClient', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('maps finalized, under-review, and pending outcomes while honoring headers', async () => {
    const getJsonMock = vi.mocked(getJson);
    getJsonMock
      .mockResolvedValueOnce({
        status: 200,
        data: {
          matchId: 'match-final',
          messageCode: 'NONE',
          outcomeStatus: 'finalized',
          pendingReason: 'none',
          policyLabel: 'standard',
          ratingDelta: 12,
          updatedEloRating: 1512,
          visibleScope: 'self_only'
        }
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          matchId: 'match-review',
          messageCode: 'RATING_UNDER_REVIEW',
          outcomeStatus: 'under_adjudication',
          pendingReason: 'adjudication_hold',
          policyLabel: 'none',
          visibleScope: 'self_only'
        }
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          matchId: 'match-pending',
          messageCode: 'RATING_PENDING',
          outcomeStatus: 'pending',
          pendingReason: 'processing_not_started',
          policyLabel: 'none',
          visibleScope: 'self_only'
        }
      })
      .mockResolvedValueOnce({
        status: 200,
        data: {
          matchId: 'match-default-pending',
          messageCode: 'RATING_PENDING',
          pendingReason: 'persistence_retry',
          policyLabel: 'none',
          visibleScope: 'self_only'
        }
      });

    await expect(
      getMatchRatingOutcome({
        matchId: 'match-final',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-1' }
      })
    ).resolves.toMatchObject({ kind: 'finalized' });

    await expect(
      getMatchRatingOutcome({
        matchId: 'match-review',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-2' }
      })
    ).resolves.toMatchObject({ kind: 'under_adjudication' });

    await expect(
      getMatchRatingOutcome({
        matchId: 'match-pending',
        sessionContext: { guestSessionId: 'guest-1', playerType: 'guest_user' }
      })
    ).resolves.toMatchObject({ kind: 'pending' });

    await expect(
      getMatchRatingOutcome({
        matchId: 'match-default-pending',
        sessionContext: { guestSessionId: 'guest-2', playerType: 'guest_user' }
      })
    ).resolves.toMatchObject({ kind: 'pending' });

    expect(getJsonMock).toHaveBeenNthCalledWith(
      1,
      '/api/ranked-matches/match-final/rating-outcome',
      {
        'x-session-id': 'session-1'
      }
    );
    expect(getJsonMock).toHaveBeenNthCalledWith(
      3,
      '/api/ranked-matches/match-pending/rating-outcome',
      {
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      }
    );
  });

  it('maps not-found and access-denied responses and throws for unexpected responses', async () => {
    const getJsonMock = vi.mocked(getJson);
    getJsonMock
      .mockResolvedValueOnce({
        status: 404,
        data: {}
      })
      .mockResolvedValueOnce({
        status: 400,
        data: {}
      })
      .mockResolvedValueOnce({
        status: 401,
        data: {
          errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
          message: 'Session invalid.'
        }
      })
      .mockResolvedValueOnce({
        status: 500,
        data: {}
      });

    await expect(
      getMatchRatingOutcome({
        matchId: 'missing',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-404' }
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_RATING_OUTCOME_NOT_FOUND',
      kind: 'not_found'
    });

    await expect(
      getMatchRatingOutcome({
        matchId: 'forbidden',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-403' }
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
      kind: 'access_denied'
    });

    await expect(
      getMatchRatingOutcome({
        matchId: 'session-invalid',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-401' }
      })
    ).resolves.toMatchObject({
      errorCode: 'MATCH_RATING_OUTCOME_FORBIDDEN',
      kind: 'access_denied',
      message: 'Session invalid.'
    });

    await expect(
      getMatchRatingOutcome({
        matchId: 'unexpected',
        sessionContext: { playerType: 'registered_user', sessionId: 'session-500' }
      })
    ).rejects.toThrow(/Unexpected match rating outcome response/i);
  });
});
