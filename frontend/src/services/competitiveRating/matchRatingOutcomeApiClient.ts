/* Purpose: Map UC-26 match rating outcome responses into frontend-safe unions. */
import { getJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

export type MatchRatingOutcomeStatus = 'finalized' | 'pending' | 'under_adjudication';
export type MatchRatingPendingReason =
  | 'processing_not_started'
  | 'persistence_retry'
  | 'missing_rating_state'
  | 'adjudication_hold'
  | 'none';
export type MatchRatingPolicyLabel = 'standard' | 'provisional' | 'none';

export interface MatchRatingOutcomeFinalizedResult {
  kind: 'finalized';
  matchId: string;
  messageCode: 'NONE';
  outcomeStatus: 'finalized';
  pendingReason: 'none';
  policyLabel: 'standard' | 'provisional';
  ratingDelta: number;
  updatedEloRating: number;
  visibleScope: 'self_only';
}

export interface MatchRatingOutcomePendingResult {
  kind: 'pending';
  matchId: string;
  messageCode: 'RATING_PENDING';
  outcomeStatus: 'pending';
  pendingReason: 'processing_not_started' | 'persistence_retry' | 'missing_rating_state';
  policyLabel: 'none';
  visibleScope: 'self_only';
}

export interface MatchRatingOutcomeUnderReviewResult {
  kind: 'under_adjudication';
  matchId: string;
  messageCode: 'RATING_UNDER_REVIEW';
  outcomeStatus: 'under_adjudication';
  pendingReason: 'adjudication_hold';
  policyLabel: 'none';
  visibleScope: 'self_only';
}

export interface MatchRatingOutcomeAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export interface MatchRatingOutcomeNotFoundResult {
  errorCode: string;
  kind: 'not_found';
  message: string;
}

export type MatchRatingOutcomeResult =
  | MatchRatingOutcomeAccessDeniedResult
  | MatchRatingOutcomeFinalizedResult
  | MatchRatingOutcomeNotFoundResult
  | MatchRatingOutcomePendingResult
  | MatchRatingOutcomeUnderReviewResult;

function createHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Retrieve the requesting participant's post-match rating outcome.
 */
export async function getMatchRatingOutcome({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: ProfileSessionContext;
}): Promise<MatchRatingOutcomeResult> {
  const response = await getJson<Record<string, unknown>>(
    `/api/ranked-matches/${encodeURIComponent(matchId)}/rating-outcome`,
    createHeaders(sessionContext)
  );

  if (response.status === 200) {
    const payload = response.data as { outcomeStatus?: MatchRatingOutcomeStatus };

    if (payload.outcomeStatus === 'finalized') {
      return {
        ...(response.data as unknown as MatchRatingOutcomeFinalizedResult),
        kind: 'finalized'
      };
    }

    if (payload.outcomeStatus === 'under_adjudication') {
      return {
        ...(response.data as unknown as MatchRatingOutcomeUnderReviewResult),
        kind: 'under_adjudication'
      };
    }

    return {
      ...(response.data as unknown as MatchRatingOutcomePendingResult),
      kind: 'pending'
    };
  }

  if (response.status === 404) {
    const notFound = response.data as { errorCode?: string; message?: string };
    return {
      errorCode: notFound.errorCode ?? 'MATCH_RATING_OUTCOME_NOT_FOUND',
      kind: 'not_found',
      message: notFound.message ?? 'Match rating outcome could not be found.'
    };
  }

  if ([400, 401, 403].includes(response.status)) {
    const denied = response.data as { errorCode?: string; message?: string };
    return {
      errorCode: denied.errorCode ?? 'MATCH_RATING_OUTCOME_FORBIDDEN',
      kind: 'access_denied',
      message: denied.message ?? 'Match rating outcome access is currently unavailable.'
    };
  }

  throw new Error('Unexpected match rating outcome response received from the server.');
}
