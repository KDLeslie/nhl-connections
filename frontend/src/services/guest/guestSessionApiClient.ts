/* Purpose: Normalize guest-session backend responses into UI-friendly guest start, retry, and end results. */
import { deleteJson, postJson } from '../apiClient';

export type GuestMode = 'casual' | 'private_lobby' | 'practice' | 'ranked';

export interface GuestSessionStartPayload {
  mode: GuestMode;
}

export interface GuestSessionSuccessResult {
  gameSessionId: string;
  gameStatus: 'active';
  guestSessionId: string;
  kind: 'success';
  modeAccess: GuestMode[];
  role: 'guest_user';
}

export interface GuestSessionSafeRetryResult {
  errorCode: 'GAME_START_FAILED_INITIAL';
  guestSessionId: string;
  guestSessionStatus: 'retry_pending';
  kind: 'safe_retry';
  message: string;
  retryWindow: {
    allowedAttempts: 1;
    expiresInSeconds: number;
    remainingAttempts: number;
  };
  safeRetryState: true;
}

export interface GuestSessionCreationFailureResult {
  errorCode: 'GUEST_SESSION_UNAVAILABLE';
  kind: 'creation_failure';
  message: string;
  retryable: true;
}

export interface GuestSessionThrottledResult {
  errorCode: 'GUEST_SESSION_THROTTLED';
  kind: 'throttled';
  message: string;
  retryAfterSeconds: number;
}

export interface GuestSessionRetryFailureResult {
  errorCode: 'GAME_START_FAILED';
  kind: 'retry_failure';
  message: string;
  retryable: false;
}

export interface GuestSessionTerminatedResult {
  errorCode: 'GUEST_SESSION_TERMINATED';
  kind: 'terminated';
  message: string;
  requiresNewGuestStart: true;
}

export interface GuestSessionEndedResult {
  kind: 'ended';
}

type GuestStartApiResponse =
  | GuestSessionCreationFailureResult
  | GuestSessionSafeRetryResult
  | GuestSessionSuccessResult
  | GuestSessionThrottledResult;

type GuestRetryApiResponse =
  | GuestSessionRetryFailureResult
  | GuestSessionSuccessResult
  | GuestSessionTerminatedResult;

type GuestDeleteApiResponse = Record<string, never>;

function createGuestHeaders(guestSessionId: string) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Start a guest session and map the backend response into a UI result.
 */
export async function startGuestSession(
  payload: GuestSessionStartPayload
): Promise<
  | GuestSessionCreationFailureResult
  | GuestSessionSafeRetryResult
  | GuestSessionSuccessResult
  | GuestSessionThrottledResult
> {
  const response = await postJson<GuestStartApiResponse>('/api/guest/sessions', payload);

  if (response.status === 201) {
    return {
      ...(response.data as GuestSessionSuccessResult),
      kind: 'success'
    };
  }

  if (response.status === 429) {
    return {
      ...(response.data as GuestSessionThrottledResult),
      kind: 'throttled'
    };
  }

  if (response.status === 503) {
    const data = response.data as GuestStartApiResponse;
    if ((data as GuestSessionSafeRetryResult).safeRetryState) {
      return {
        ...(data as GuestSessionSafeRetryResult),
        kind: 'safe_retry'
      };
    }

    return {
      ...(data as GuestSessionCreationFailureResult),
      kind: 'creation_failure'
    };
  }

  throw new Error('Unexpected guest start response received from the server.');
}

/**
 * Retry a previously failed guest game start within the documented retry window.
 */
export async function retryGuestSessionStart(
  guestSessionId: string
): Promise<GuestSessionRetryFailureResult | GuestSessionSuccessResult | GuestSessionTerminatedResult> {
  const response = await postJson<GuestRetryApiResponse>(
    `/api/guest/sessions/${guestSessionId}/retry-start`,
    {},
    createGuestHeaders(guestSessionId)
  );

  if (response.status === 200) {
    return {
      ...(response.data as GuestSessionSuccessResult),
      kind: 'success',
      modeAccess: (response.data as GuestSessionSuccessResult).modeAccess ?? [],
      role: (response.data as GuestSessionSuccessResult).role ?? 'guest_user'
    };
  }

  if (response.status === 410) {
    return {
      ...(response.data as GuestSessionTerminatedResult),
      kind: 'terminated'
    };
  }

  if (response.status === 503) {
    return {
      ...(response.data as GuestSessionRetryFailureResult),
      kind: 'retry_failure'
    };
  }

  throw new Error('Unexpected guest retry response received from the server.');
}

/**
 * End a guest session and clear the temporary guest identity.
 */
export async function endGuestSession(guestSessionId: string): Promise<GuestSessionEndedResult> {
  const response = await deleteJson<GuestDeleteApiResponse>(
    `/api/guest/sessions/${guestSessionId}`,
    createGuestHeaders(guestSessionId)
  );

  if (response.status === 204) {
    return {
      kind: 'ended'
    };
  }

  throw new Error('Unexpected guest end response received from the server.');
}
