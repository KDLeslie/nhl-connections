/* Purpose: Call UC-13/UC-14 in-match powerup list, activation, and resync endpoints with participant-scoped headers. */
import { getJson, postJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';
import type {
  MatchPowerupActivationResponse,
  MatchPowerupActivationResult,
  MatchPowerupListResponse,
  MatchPowerupListResult,
  MatchPowerupResyncResponse,
  MatchPowerupResyncResult,
  MatchPowerupServiceError
} from './matchPowerupTypes';

function createMatchHeaders(sessionContext: MatchSessionContext): Record<string, string> {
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

function toServiceError(status: number, payload: Record<string, unknown>, fallbackMessage: string): MatchPowerupServiceError {
  return {
    errorCode: typeof payload.errorCode === 'string' ? payload.errorCode : undefined,
    kind: 'error',
    message: typeof payload.message === 'string' ? payload.message : fallbackMessage,
    status
  };
}

/**
 * Load participant-scoped in-match powerups for one active match.
 */
export async function getMatchPowerupOptions({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<MatchPowerupListResult> {
  const response = await getJson<MatchPowerupListResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/powerups`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as MatchPowerupListResponse,
      kind: 'loaded',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to load in-match powerups right now.'
  );
}

/**
 * Submit one in-match powerup activation request.
 */
export async function activateMatchPowerup({
  matchId,
  powerupId,
  sessionContext,
  target
}: {
  matchId: string;
  powerupId: string;
  sessionContext: MatchSessionContext;
  target?: Record<string, unknown>;
}): Promise<MatchPowerupActivationResult> {
  const response = await postJson<MatchPowerupActivationResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/powerups/activations`,
    {
      ...(target ? { target } : {}),
      powerupId
    },
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200 && response.data.outcome === 'consumed') {
    return {
      data: response.data as MatchPowerupActivationResponse & { outcome: 'consumed' },
      kind: 'consumed',
      status: 200
    };
  }

  if (response.status === 409 || response.status === 422) {
    const payload = response.data as MatchPowerupActivationResponse;
    if (payload.outcome === 'consumed') {
      return toServiceError(
        response.status,
        response.data as Record<string, unknown>,
        'Unexpected activation response was returned by the server.'
      );
    }

    return {
      data: payload,
      kind: 'rejected',
      status: response.status
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to activate this powerup right now.'
  );
}

/**
 * Request latest-snapshot-only powerup resynchronization after reconnect.
 */
export async function resyncMatchPowerups({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: MatchSessionContext;
}): Promise<MatchPowerupResyncResult> {
  const response = await postJson<MatchPowerupResyncResponse & Record<string, unknown>>(
    `/api/matches/${encodeURIComponent(matchId)}/powerups/resync`,
    {},
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      data: response.data as MatchPowerupResyncResponse,
      kind: 'resynced',
      status: 200
    };
  }

  return toServiceError(
    response.status,
    response.data as Record<string, unknown>,
    'Unable to resynchronize powerup state right now.'
  );
}
