/* Purpose: Map UC-025 competitive-rating ensure and retrieval responses into frontend-safe unions. */
import { getJson, postJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

export type CompetitiveRatingContext = 'competitive_profile' | 'ranked_match' | 'ranked_queue';

export interface CompetitiveRatingEnsureAvailableResult {
  contextAccessAllowed: true;
  eloRating: number;
  initializedAt: string;
  kind: 'available';
  messageCode: 'NONE';
  requestedContext: CompetitiveRatingContext;
  status: 'baseline_created' | 'existing_rating';
}

export interface CompetitiveRatingEnsureGuestRestrictedResult {
  contextAccessAllowed: false;
  kind: 'guest_restricted';
  message: string;
  messageCode: 'ACCOUNT_REQUIRED';
  requestedContext: CompetitiveRatingContext;
  status: 'guest_restricted';
}

export interface CompetitiveRatingEnsureTemporaryUnavailableResult {
  contextAccessAllowed: boolean;
  kind: 'temporary_unavailable';
  message: string;
  messageCode: 'RANKING_TEMPORARILY_UNAVAILABLE';
  rankedEntryBlocked: boolean;
  reason: 'existing_record_invalid' | 'storage_unavailable';
  requestedContext: CompetitiveRatingContext;
  retryable: true;
  status: 'temporary_unavailable';
}

export interface CompetitiveRatingAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export type CompetitiveRatingEnsureResult =
  | CompetitiveRatingAccessDeniedResult
  | CompetitiveRatingEnsureAvailableResult
  | CompetitiveRatingEnsureGuestRestrictedResult
  | CompetitiveRatingEnsureTemporaryUnavailableResult;

export interface CompetitiveRatingReadAvailableResult {
  eloRating: number;
  initializedAt: string;
  kind: 'available';
  lastRetrievedAt: string;
  visibleContexts: CompetitiveRatingContext[];
}

export interface CompetitiveRatingNotInitializedResult {
  errorCode: 'COMPETITIVE_RATING_NOT_INITIALIZED';
  kind: 'not_initialized';
  message: string;
  nextAction: 'call_ensure';
}

export interface CompetitiveRatingReadTemporaryUnavailableResult {
  errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE';
  kind: 'temporary_unavailable';
  message: string;
  reason: 'existing_record_invalid' | 'storage_unavailable';
  retryable: true;
}

export type CompetitiveRatingReadResult =
  | CompetitiveRatingAccessDeniedResult
  | CompetitiveRatingNotInitializedResult
  | CompetitiveRatingReadAvailableResult
  | CompetitiveRatingReadTemporaryUnavailableResult;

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
 * Ensure the current player has an initialized competitive rating for one context.
 */
export async function ensureCompetitiveRating(
  requestedContext: CompetitiveRatingContext,
  sessionContext: ProfileSessionContext
): Promise<CompetitiveRatingEnsureResult> {
  const response = await postJson<Record<string, unknown>>(
    '/api/competitive-rating/ensure',
    {
      requestedContext
    },
    createHeaders(sessionContext)
  );

  if (response.status === 200 || response.status === 201) {
    return {
      ...(response.data as unknown as CompetitiveRatingEnsureAvailableResult),
      kind: 'available'
    };
  }

  if (
    response.status === 403 &&
    (response.data as { status?: string }).status === 'guest_restricted'
  ) {
    return {
      ...(response.data as unknown as CompetitiveRatingEnsureGuestRestrictedResult),
      kind: 'guest_restricted'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as CompetitiveRatingEnsureTemporaryUnavailableResult),
      kind: 'temporary_unavailable'
    };
  }

  if (response.status === 400 || response.status === 401 || response.status === 403) {
    const denied = response.data as { errorCode?: string; message?: string };
    return {
      errorCode: denied.errorCode ?? 'COMPETITIVE_RATING_ACCESS_DENIED',
      kind: 'access_denied',
      message: denied.message ?? 'Competitive rating access is currently unavailable.'
    };
  }

  throw new Error('Unexpected competitive-rating ensure response received from the server.');
}

/**
 * Retrieve the current competitive rating payload for the current session.
 */
export async function getCurrentCompetitiveRating(
  sessionContext: ProfileSessionContext
): Promise<CompetitiveRatingReadResult> {
  const response = await getJson<Record<string, unknown>>(
    '/api/competitive-rating',
    createHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      ...(response.data as unknown as CompetitiveRatingReadAvailableResult),
      kind: 'available'
    };
  }

  if (response.status === 409) {
    return {
      ...(response.data as unknown as CompetitiveRatingNotInitializedResult),
      kind: 'not_initialized'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as CompetitiveRatingReadTemporaryUnavailableResult),
      kind: 'temporary_unavailable'
    };
  }

  if (response.status === 401 || response.status === 403) {
    const denied = response.data as { errorCode?: string; message?: string };
    return {
      errorCode: denied.errorCode ?? 'COMPETITIVE_RATING_ACCESS_DENIED',
      kind: 'access_denied',
      message: denied.message ?? 'Competitive rating access is currently unavailable.'
    };
  }

  throw new Error('Unexpected competitive-rating retrieval response received from the server.');
}
