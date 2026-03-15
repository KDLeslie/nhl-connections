/* Purpose: Map UC-18 public-lobby join and create responses into stable UI-friendly result unions. */
import { defaultPublicLobbyPreferences, PUBLIC_LOBBY_FRONTEND_CONFIG } from '../config/publicLobbyConfig';
import type { ProfileSessionContext } from './profileApiClient';
import { postJson } from './apiClient';
import type {
  PublicLobbyAssignedResult,
  PublicLobbyErrorResult,
  PublicLobbyJoinResult,
  PublicLobbyMatchmakingPreferences,
  PublicLobbyNoLobbyResult
} from '../types/publicLobby';

interface PublicLobbyJoinApiSuccessPayload {
  assignment?: PublicLobbyAssignedResult['assignment'];
  message?: string;
  options?: PublicLobbyNoLobbyResult['options'];
  result: 'assigned' | 'late_join_denied' | 'no_lobby' | 'retrying';
  retryAfterSeconds?: number;
}

interface PublicLobbyJoinApiErrorPayload {
  errorCode: string;
  fieldErrors?: PublicLobbyErrorResult['fieldErrors'];
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

function createJoinHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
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

function mapSuccessResponse(
  payload: PublicLobbyJoinApiSuccessPayload
): Exclude<PublicLobbyJoinResult, PublicLobbyErrorResult> {
  if (payload.result === 'assigned') {
    return {
      assignment: payload.assignment as PublicLobbyAssignedResult['assignment'],
      kind: 'assigned'
    };
  }

  if (payload.result === 'no_lobby') {
    return {
      kind: 'no_lobby',
      message: payload.message ?? 'No compatible public lobby is available right now.',
      options: payload.options ?? []
    };
  }

  if (payload.result === 'retrying') {
    return {
      kind: 'retrying',
      message: payload.message ?? 'Retry matchmaking in a moment.',
      retryAfterSeconds: payload.retryAfterSeconds ?? 0
    };
  }

  if (payload.result === 'late_join_denied') {
    return {
      kind: 'late_join_denied',
      message: payload.message ?? 'Late join is not available for this lobby.'
    };
  }

  throw new Error('Unexpected public lobby join response received from the server.');
}

function mapErrorResponse(
  payload: PublicLobbyJoinApiErrorPayload,
  sessionContext: ProfileSessionContext | null
): PublicLobbyErrorResult {
  return {
    continuationHint:
      payload.errorCode === 'UNAUTHORIZED' &&
      sessionContext?.playerType === 'registered_user' &&
      PUBLIC_LOBBY_FRONTEND_CONFIG.allowGuestContinuationOnAuthFailure
        ? 'continue_as_guest'
        : undefined,
    errorCode: payload.errorCode,
    fieldErrors: payload.fieldErrors,
    kind: 'error',
    message: payload.message,
    retryAfterSeconds: payload.retryAfterSeconds,
    retryable: payload.retryable
  };
}

async function postPublicLobbyRequest({
  endpoint,
  expectedSuccessStatuses,
  idempotencyKey,
  preferences,
  sessionContext
}: {
  endpoint: string;
  expectedSuccessStatuses: number[];
  idempotencyKey?: string;
  preferences?: PublicLobbyMatchmakingPreferences;
  sessionContext: ProfileSessionContext | null;
}): Promise<PublicLobbyJoinResult> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or log in before joining public matchmaking.'
    };
  }

  const response = await postJson<
    PublicLobbyJoinApiErrorPayload | PublicLobbyJoinApiSuccessPayload
  >(
    endpoint,
    {
      preferences
    },
    {
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      ...createJoinHeaders(sessionContext)
    }
  );

  if (expectedSuccessStatuses.includes(response.status)) {
    return mapSuccessResponse(response.data as PublicLobbyJoinApiSuccessPayload);
  }

  if ([400, 401, 403, 409, 429, 503].includes(response.status)) {
    return mapErrorResponse(
      response.data as PublicLobbyJoinApiErrorPayload,
      sessionContext
    );
  }

  throw new Error('Unexpected public lobby join response received from the server.');
}

/**
 * Join a public lobby using the supplied player session and matchmaking preferences.
 */
export async function joinPublicLobby({
  idempotencyKey,
  preferences = defaultPublicLobbyPreferences,
  sessionContext
}: {
  idempotencyKey?: string;
  preferences?: PublicLobbyMatchmakingPreferences;
  sessionContext: ProfileSessionContext | null;
}): Promise<PublicLobbyJoinResult> {
  return postPublicLobbyRequest({
    endpoint: PUBLIC_LOBBY_FRONTEND_CONFIG.endpoints.join,
    expectedSuccessStatuses: [200],
    idempotencyKey,
    preferences,
    sessionContext
  });
}

/**
 * Create a public lobby with the supplied player session and preferences.
 */
export async function createPublicLobby({
  idempotencyKey,
  preferences = defaultPublicLobbyPreferences,
  sessionContext
}: {
  idempotencyKey?: string;
  preferences?: PublicLobbyMatchmakingPreferences;
  sessionContext: ProfileSessionContext | null;
}): Promise<PublicLobbyJoinResult> {
  return postPublicLobbyRequest({
    endpoint: PUBLIC_LOBBY_FRONTEND_CONFIG.endpoints.create,
    expectedSuccessStatuses: [200, 201],
    idempotencyKey,
    preferences,
    sessionContext
  });
}
