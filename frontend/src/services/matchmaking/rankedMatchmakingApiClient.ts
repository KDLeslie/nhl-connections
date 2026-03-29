/* Purpose: Map UC-28 ranked matchmaking queue API responses into frontend-safe unions. */
import { deleteJson, getJson, postJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';

const REQUEST_STATUS_VALUES = [
  'queued',
  'searching_initial_band',
  'searching_expanded_band',
  'reserved_for_assignment',
  'matched',
  'timed_out',
  'requeued_after_creation_failure'
] as const;

const RATING_STATUS_VALUES = ['established', 'provisional', 'unrated'] as const;
const ACTIVE_BAND_STATE_VALUES = ['initial', 'expanded'] as const;
const MESSAGE_CODE_VALUES = [
  'RANKED_QUEUE_SEARCHING',
  'RANKED_QUEUE_EXPANDED',
  'RANKED_QUEUE_MATCHED',
  'RANKED_QUEUE_NO_MATCH_FOUND',
  'RANKED_QUEUE_CREATION_DELAY',
  'RANKED_QUEUE_REQUEUED'
] as const;
const PREFERRED_OPPONENT_VALUES = [
  'none',
  'provisional_preferred',
  'connection_priority_within_band'
] as const;

export type RankedMatchmakingRequestStatus = (typeof REQUEST_STATUS_VALUES)[number];
export type RankedMatchmakingRatingStatus = (typeof RATING_STATUS_VALUES)[number];
export type RankedMatchmakingActiveBandState = (typeof ACTIVE_BAND_STATE_VALUES)[number];
export type RankedMatchmakingMessageCode = (typeof MESSAGE_CODE_VALUES)[number];
export type RankedMatchmakingPreferredOpponentClass = (typeof PREFERRED_OPPONENT_VALUES)[number];
export type RankedMatchmakingEventType =
  | 'ranked_queue_searching'
  | 'ranked_queue_expanded'
  | 'ranked_queue_matched'
  | 'ranked_queue_no_match_found'
  | 'ranked_queue_creation_delay'
  | 'ranked_queue_requeued';

export interface RankedMatchmakingRequestSnapshot {
  activeBandState: RankedMatchmakingActiveBandState;
  matchId: string | null;
  participantId: string | null;
  messageCode: RankedMatchmakingMessageCode;
  preferredOpponentClass: RankedMatchmakingPreferredOpponentClass;
  ratingStatus: RankedMatchmakingRatingStatus;
  requestId: string;
  status: RankedMatchmakingRequestStatus;
  timeoutAt: string;
  waitProgressSeconds: number;
}

export interface RankedMatchmakingAccessDeniedResult {
  errorCode: string;
  kind: 'access_denied';
  message: string;
}

export interface RankedMatchmakingForbiddenResult {
  errorCode: 'RANKED_MATCHMAKING_FORBIDDEN';
  kind: 'forbidden';
  message: string;
  queueRequestCreated: false;
}

export interface RankedMatchmakingAcceptedResult {
  duplicated: boolean;
  kind: 'accepted';
  snapshot: RankedMatchmakingRequestSnapshot;
}

export interface RankedMatchmakingStatusResult {
  kind: 'status';
  snapshot: RankedMatchmakingRequestSnapshot;
}

export interface RankedMatchmakingNotFoundResult {
  errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND';
  kind: 'not_found';
  message: string;
}

export interface RankedMatchmakingLeaveResult {
  kind: 'left';
}

export interface RankedMatchmakingEventPayload {
  matchId: string | null;
  messageCode: RankedMatchmakingMessageCode;
  occurredAt: string;
  participantId?: string | null;
  preservedWaitProgress?: boolean;
  requestId: string;
  timeoutWindowReset?: boolean;
  waitProgressSeconds: number;
}

export interface RankedMatchmakingRealtimeEvent {
  eventType: RankedMatchmakingEventType;
  payload: RankedMatchmakingEventPayload;
  requestId: string;
}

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

function asString(value: unknown, fallback = '') {
  return typeof value === 'string' && value.length > 0 ? value : fallback;
}

function asNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asRequestStatus(value: unknown): RankedMatchmakingRequestStatus {
  return REQUEST_STATUS_VALUES.includes(value as RankedMatchmakingRequestStatus)
    ? (value as RankedMatchmakingRequestStatus)
    : 'queued';
}

function asRatingStatus(value: unknown): RankedMatchmakingRatingStatus {
  return RATING_STATUS_VALUES.includes(value as RankedMatchmakingRatingStatus)
    ? (value as RankedMatchmakingRatingStatus)
    : 'unrated';
}

function asActiveBandState(value: unknown): RankedMatchmakingActiveBandState {
  return ACTIVE_BAND_STATE_VALUES.includes(value as RankedMatchmakingActiveBandState)
    ? (value as RankedMatchmakingActiveBandState)
    : 'initial';
}

function asMessageCode(value: unknown): RankedMatchmakingMessageCode {
  return MESSAGE_CODE_VALUES.includes(value as RankedMatchmakingMessageCode)
    ? (value as RankedMatchmakingMessageCode)
    : 'RANKED_QUEUE_SEARCHING';
}

function asPreferredOpponentClass(value: unknown): RankedMatchmakingPreferredOpponentClass {
  return PREFERRED_OPPONENT_VALUES.includes(value as RankedMatchmakingPreferredOpponentClass)
    ? (value as RankedMatchmakingPreferredOpponentClass)
    : 'none';
}

function toSnapshot(payload: Record<string, unknown>): RankedMatchmakingRequestSnapshot {
  return {
    activeBandState: asActiveBandState(payload.activeBandState),
    matchId: asString(payload.matchId, '') || null,
    participantId: asString(payload.participantId, '') || null,
    messageCode: asMessageCode(payload.messageCode),
    preferredOpponentClass: asPreferredOpponentClass(payload.preferredOpponentClass),
    ratingStatus: asRatingStatus(payload.ratingStatus),
    requestId: asString(payload.requestId, 'unknown-request'),
    status: asRequestStatus(payload.status),
    timeoutAt: asString(payload.timeoutAt, '1970-01-01T00:00:00.000Z'),
    waitProgressSeconds: asNumber(payload.waitProgressSeconds, 0)
  };
}

/**
 * Enter the ranked matchmaking queue for one session context.
 */
export async function enterRankedMatchmakingQueue(
  sessionContext: ProfileSessionContext,
  clientRequestId?: string
): Promise<
  RankedMatchmakingAcceptedResult | RankedMatchmakingAccessDeniedResult | RankedMatchmakingForbiddenResult
> {
  const response = await postJson<Record<string, unknown>>(
    '/api/matchmaking/ranked/requests',
    {
      clientRequestId,
      mode: 'ranked_head_to_head'
    },
    createHeaders(sessionContext)
  );

  if (response.status === 200 || response.status === 202) {
    return {
      duplicated: response.status === 200,
      kind: 'accepted',
      snapshot: toSnapshot(response.data)
    };
  }

  if (response.status === 403 && response.data.queueRequestCreated === false) {
    return {
      errorCode: 'RANKED_MATCHMAKING_FORBIDDEN',
      kind: 'forbidden',
      message: asString(response.data.message, 'Ranked matchmaking is not available for this session.'),
      queueRequestCreated: false
    };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      errorCode: asString(response.data.errorCode, 'RANKED_MATCHMAKING_ACCESS_DENIED'),
      kind: 'access_denied',
      message: asString(response.data.message, 'Ranked matchmaking access is currently unavailable.')
    };
  }

  throw new Error('Unexpected ranked-matchmaking entry response received from the server.');
}

/**
 * Retrieve one authoritative ranked queue request status snapshot.
 */
export async function getRankedMatchmakingRequestStatus(
  requestId: string,
  sessionContext: ProfileSessionContext
): Promise<
  RankedMatchmakingStatusResult | RankedMatchmakingNotFoundResult | RankedMatchmakingAccessDeniedResult
> {
  const response = await getJson<Record<string, unknown>>(
    `/api/matchmaking/ranked/requests/${requestId}`,
    createHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'status',
      snapshot: toSnapshot(response.data)
    };
  }

  if (response.status === 404) {
    return {
      errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
      kind: 'not_found',
      message: asString(response.data.message, 'The ranked queue request was not found.')
    };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      errorCode: asString(response.data.errorCode, 'RANKED_MATCHMAKING_ACCESS_DENIED'),
      kind: 'access_denied',
      message: asString(response.data.message, 'Ranked matchmaking access is currently unavailable.')
    };
  }

  throw new Error('Unexpected ranked-matchmaking status response received from the server.');
}

/**
 * Leave one ranked queue request.
 */
export async function leaveRankedMatchmakingQueue(
  requestId: string,
  sessionContext: ProfileSessionContext
): Promise<
  RankedMatchmakingLeaveResult | RankedMatchmakingNotFoundResult | RankedMatchmakingAccessDeniedResult
> {
  const response = await deleteJson<Record<string, unknown>>(
    `/api/matchmaking/ranked/requests/${requestId}`,
    createHeaders(sessionContext)
  );

  if (response.status === 204) {
    return {
      kind: 'left'
    };
  }

  if (response.status === 404) {
    return {
      errorCode: 'RANKED_MATCHMAKING_REQUEST_NOT_FOUND',
      kind: 'not_found',
      message: asString(response.data.message, 'The ranked queue request was not found.')
    };
  }

  if (response.status === 401 || response.status === 403) {
    return {
      errorCode: asString(response.data.errorCode, 'RANKED_MATCHMAKING_ACCESS_DENIED'),
      kind: 'access_denied',
      message: asString(response.data.message, 'Ranked matchmaking access is currently unavailable.')
    };
  }

  throw new Error('Unexpected ranked-matchmaking leave response received from the server.');
}
