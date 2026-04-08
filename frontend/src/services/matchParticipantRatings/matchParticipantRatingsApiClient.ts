/* Purpose: Map UC-027 match participant-rating API responses into frontend-safe result unions for roster and panel views. */
import { getJson } from '../apiClient';
import type { MatchSessionContext } from '../connectionValidationApi';

export type MatchParticipantRatingPhase = 'in_match' | 'pre_match';
export type MatchParticipantRatingsSource =
  | 'auto_retry'
  | 'manual_retry'
  | 'panel_open'
  | 'panel_refresh'
  | 'reconnect_reload'
  | 'roster_open';
export type MatchParticipantRatingState =
  | 'exact_rating'
  | 'provisional_unrated'
  | 'rating_hidden'
  | 'temporarily_unavailable';
export type MatchParticipantRatingsVisibilityPolicy =
  | 'exact_rating_display'
  | 'non_ranked_rating_hidden'
  | 'privacy_restricted_rating_hidden';

export interface MatchParticipantRatingItem {
  displayName: string;
  exactEloRating: number | null;
  participantId: string;
  policyReason:
    | 'exact_rating_display'
    | 'no_established_rating'
    | 'non_ranked_restriction'
    | 'privacy_restriction'
    | 'retrieval_temporarily_unavailable';
  ratingState: MatchParticipantRatingState;
  stateLabelKey:
    | 'EXACT_RATING'
    | 'PROVISIONAL_OR_UNRATED'
    | 'RATING_HIDDEN'
    | 'RATING_TEMPORARILY_UNAVAILABLE';
}

export interface MatchParticipantRatingsLoadedResult {
  autoRetryScheduled: false;
  generatedAt: string;
  kind: 'loaded';
  manualRetryAvailable: false;
  matchId: string;
  panelState: 'loaded';
  participants: MatchParticipantRatingItem[];
  phase: MatchParticipantRatingPhase;
  temporaryNoticeVisible: false;
  visibilityPolicy: MatchParticipantRatingsVisibilityPolicy;
}

export interface MatchParticipantRatingsPartialSuccessResult {
  autoRetryScheduled: true;
  generatedAt: string;
  kind: 'partial_success';
  manualRetryAvailable: true;
  matchId: string;
  nextAutoRetrySeconds: number;
  panelState: 'partial_success';
  participants: MatchParticipantRatingItem[];
  phase: MatchParticipantRatingPhase;
  temporaryNoticeVisible: true;
  visibilityPolicy: MatchParticipantRatingsVisibilityPolicy;
}

export interface MatchParticipantRatingsTemporaryUnavailableResult {
  autoRetryScheduled: boolean;
  kind: 'temporary_unavailable';
  manualRetryAvailable: boolean;
  matchId: string;
  message: string;
  messageCode: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE';
  nextAutoRetrySeconds: number;
  panelState: 'temporarily_unavailable';
  phase: MatchParticipantRatingPhase;
  retryable: true;
  status: 'temporary_unavailable';
}

export interface MatchParticipantRatingsAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export type MatchParticipantRatingsResult =
  | MatchParticipantRatingsAccessDeniedResult
  | MatchParticipantRatingsLoadedResult
  | MatchParticipantRatingsPartialSuccessResult
  | MatchParticipantRatingsTemporaryUnavailableResult;

function createHeaders(sessionContext: MatchSessionContext): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-match-participant-id': sessionContext.participantId,
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-match-participant-id': sessionContext.participantId,
    'x-player-role': 'guest_user'
  };
}

function createPath({
  matchId,
  phase,
  source
}: {
  matchId: string;
  phase: MatchParticipantRatingPhase;
  source: MatchParticipantRatingsSource;
}) {
  const searchParams = new URLSearchParams({
    phase,
    source
  });

  return `/api/matches/${encodeURIComponent(matchId)}/participants/ratings?${searchParams.toString()}`;
}

/**
 * Load the current participant-rating view for one roster or participant-panel surface.
 */
export async function getMatchParticipantRatingsView({
  matchId,
  phase,
  sessionContext,
  source
}: {
  matchId: string;
  phase: MatchParticipantRatingPhase;
  sessionContext: MatchSessionContext;
  source: MatchParticipantRatingsSource;
}): Promise<MatchParticipantRatingsResult> {
  const response = await getJson<Record<string, unknown>>(
    createPath({
      matchId,
      phase,
      source
    }),
    createHeaders(sessionContext)
  );

  if (response.status === 200 && response.data.panelState === 'loaded') {
    return {
      ...(response.data as unknown as MatchParticipantRatingsLoadedResult),
      kind: 'loaded'
    };
  }

  if (response.status === 206 && response.data.panelState === 'partial_success') {
    return {
      ...(response.data as unknown as MatchParticipantRatingsPartialSuccessResult),
      kind: 'partial_success'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as MatchParticipantRatingsTemporaryUnavailableResult),
      kind: 'temporary_unavailable'
    };
  }

  if ([400, 401, 403, 404].includes(response.status)) {
    const denied = response.data as {
      errorCode?: string;
      message?: string;
    };

    return {
      errorCode: denied.errorCode ?? 'MATCH_PARTICIPANT_RATINGS_ACCESS_DENIED',
      kind: 'access_denied',
      message: denied.message ?? 'Match participant ratings are currently unavailable.'
    };
  }

  throw new Error('Unexpected match participant ratings response received from the server.');
}
