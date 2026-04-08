/* Purpose: Map profile summary and history API responses into UI-friendly result unions for UC-04. */
import { getJson } from './apiClient';

export interface RecentGameSummaryItem {
  gameId: string;
  opponentLabel: string;
  outcome: 'draw' | 'loss' | 'unknown' | 'win';
  playedAt: string;
}

export interface RegisteredProfileSessionContext {
  accountId?: string;
  playerType: 'registered_user';
  sessionId: string;
}

export interface GuestProfileSessionContext {
  guestSessionId: string;
  playerType: 'guest_user';
}

export type ProfileSessionContext = GuestProfileSessionContext | RegisteredProfileSessionContext;

export interface RegisteredProfileSummaryResult {
  autoRefreshEnabled: false;
  eloRating: number;
  kind: 'summary';
  losses: number;
  playerType: 'registered_user';
  recentGames: RecentGameSummaryItem[];
  snapshotCapturedAt: string;
  wins: number;
}

export interface GuestProfileSummaryResult {
  autoRefreshEnabled: false;
  eloRating: number;
  kind: 'summary';
  losses: number;
  playerType: 'guest_user';
  recentGames: RecentGameSummaryItem[];
  snapshotCapturedAt: string;
  wins: number;
}

export interface PartialProfileSummaryResult {
  availableData: {
    eloRating?: number;
    losses?: number;
    recentGames?: RecentGameSummaryItem[];
    wins?: number;
  };
  kind: 'partial';
  message: string;
  missingFields: string[];
  playerType: 'registered_user';
  snapshotCapturedAt: string;
}

export interface ProfileUnavailableResult {
  errorCode: 'PROFILE_UNAVAILABLE';
  kind: 'unavailable';
  message: string;
  retryHint: 'refresh_or_revisit_profile';
  retryable: true;
}

export interface ProfileAccessDeniedResult {
  errorCode: 'PROFILE_ACCESS_DENIED_SESSION_INVALID';
  kind: 'access_denied';
  message: string;
  recoveryAction: 'relogin' | 'start_new_guest_session';
}

export type ProfileSummaryResult =
  | GuestProfileSummaryResult
  | PartialProfileSummaryResult
  | ProfileAccessDeniedResult
  | ProfileUnavailableResult
  | RegisteredProfileSummaryResult;

export interface ProfileHistorySuccessResult {
  accountId: string;
  games: RecentGameSummaryItem[];
  kind: 'history';
  retrievedAt: string;
}

export interface ProfileHistoryForbiddenResult {
  errorCode: 'PROFILE_HISTORY_REGISTERED_ONLY';
  kind: 'history_forbidden';
  message: string;
}

export type ProfileHistoryResult =
  | ProfileAccessDeniedResult
  | ProfileHistoryForbiddenResult
  | ProfileHistorySuccessResult
  | ProfileUnavailableResult;

/**
 * Create the request headers for either a registered or guest profile request.
 * @param {ProfileSessionContext} sessionContext
 */
function createProfileHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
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
 * Load the current player profile summary snapshot.
 */
export async function getProfileSummary(
  sessionContext: ProfileSessionContext
): Promise<ProfileSummaryResult> {
  const response = await getJson<ProfileSummaryResult>('/api/profile/summary', createProfileHeaders(sessionContext));

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'summary'
    } as GuestProfileSummaryResult | RegisteredProfileSummaryResult;
  }

  if (response.status === 206) {
    return {
      ...response.data,
      kind: 'partial'
    } as PartialProfileSummaryResult;
  }

  if (response.status === 401) {
    return {
      ...response.data,
      kind: 'access_denied'
    } as ProfileAccessDeniedResult;
  }

  if (response.status === 503) {
    return {
      ...response.data,
      kind: 'unavailable'
    } as ProfileUnavailableResult;
  }

  throw new Error('Unexpected profile summary response received from the server.');
}

/**
 * Load the full registered-player match history.
 */
export async function getProfileHistory(
  sessionContext: RegisteredProfileSessionContext
): Promise<ProfileHistoryResult> {
  const response = await getJson<ProfileHistoryResult>('/api/profile/history', createProfileHeaders(sessionContext));

  if (response.status === 200) {
    return {
      ...response.data,
      kind: 'history'
    } as ProfileHistorySuccessResult;
  }

  if (response.status === 401) {
    return {
      ...response.data,
      kind: 'access_denied'
    } as ProfileAccessDeniedResult;
  }

  if (response.status === 403) {
    return {
      ...response.data,
      kind: 'history_forbidden'
    } as ProfileHistoryForbiddenResult;
  }

  if (response.status === 503) {
    return {
      ...response.data,
      kind: 'unavailable'
    } as ProfileUnavailableResult;
  }

  throw new Error('Unexpected profile history response received from the server.');
}
