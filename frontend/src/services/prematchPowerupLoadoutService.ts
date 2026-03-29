/* Purpose: Call UC-12 pre-match powerup routes and map HTTP responses into typed frontend result unions. */
import type {
  PrematchAccessDeniedResult,
  PrematchLoadoutSaveResult,
  PrematchPowerupSelectionResult,
  PrematchSessionContext
} from './prematchPowerupLoadoutTypes';

function createHeaders(sessionContext: PrematchSessionContext): Record<string, string> {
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

async function requestJson<TResponse>({
  body,
  headers,
  method,
  path
}: {
  body?: Record<string, unknown>;
  headers: Record<string, string>;
  method: 'GET' | 'PUT';
  path: string;
}): Promise<{
  data: TResponse;
  status: number;
}> {
  const response = await fetch(path, {
    ...(body ? { body: JSON.stringify(body) } : {}),
    headers: body
      ? {
          'content-type': 'application/json',
          ...headers
        }
      : headers,
    method
  });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as TResponse) : ({} as TResponse);
  return {
    data,
    status: response.status
  };
}

function mapAccessDenied(data: Record<string, unknown>): PrematchAccessDeniedResult {
  return {
    errorCode:
      typeof data.errorCode === 'string'
        ? data.errorCode
        : 'PREMATCH_POWERUP_ACCESS_DENIED',
    kind: 'access_denied',
    message:
      typeof data.message === 'string'
        ? data.message
        : 'Pre-match powerup loadout access is currently unavailable.'
  };
}

/**
 * Load one participant-scoped pre-match powerup selection state.
 */
export async function getPrematchPowerupSelectionState({
  matchId,
  sessionContext
}: {
  matchId: string;
  sessionContext: PrematchSessionContext;
}): Promise<PrematchPowerupSelectionResult> {
  const response = await requestJson<Record<string, unknown>>({
    headers: createHeaders(sessionContext),
    method: 'GET',
    path: `/api/matches/${encodeURIComponent(matchId)}/pre-match/powerups`
  });

  if (response.status === 200) {
    return {
      ...(response.data as unknown as PrematchPowerupSelectionResult),
      kind: 'selection_state'
    } as PrematchPowerupSelectionResult;
  }

  if (response.status === 503) {
    return {
      ...(response.data as unknown as PrematchPowerupSelectionResult),
      kind: 'selection_data_unavailable'
    } as PrematchPowerupSelectionResult;
  }

  if ([400, 401, 403, 404].includes(response.status)) {
    return mapAccessDenied(response.data);
  }

  throw new Error('Unexpected pre-match selection response received from the server.');
}

/**
 * Save or replace one participant pre-match loadout candidate.
 */
export async function savePrematchPowerupLoadout({
  matchId,
  selectedPowerupIds,
  sessionContext
}: {
  matchId: string;
  selectedPowerupIds: string[];
  sessionContext: PrematchSessionContext;
}): Promise<PrematchLoadoutSaveResult> {
  const response = await requestJson<Record<string, unknown>>({
    body: {
      selectedPowerupIds
    },
    headers: createHeaders(sessionContext),
    method: 'PUT',
    path: `/api/matches/${encodeURIComponent(matchId)}/pre-match/powerups/loadout`
  });
  const saveStatus = response.data.saveStatus;

  if (response.status === 200 && saveStatus === 'confirmed') {
    return {
      ...(response.data as unknown as PrematchLoadoutSaveResult),
      kind: 'confirmed'
    } as PrematchLoadoutSaveResult;
  }

  if (response.status === 422 && saveStatus === 'rejected_invalid_loadout') {
    return {
      ...(response.data as unknown as PrematchLoadoutSaveResult),
      kind: 'rejected_invalid_loadout'
    } as PrematchLoadoutSaveResult;
  }

  if (response.status === 503 && saveStatus === 'manual_retry_required') {
    return {
      ...(response.data as unknown as PrematchLoadoutSaveResult),
      kind: 'manual_retry_required'
    } as PrematchLoadoutSaveResult;
  }

  if (response.status === 503 && saveStatus === 'selection_data_unavailable') {
    return {
      ...(response.data as unknown as PrematchLoadoutSaveResult),
      kind: 'selection_data_unavailable'
    } as PrematchLoadoutSaveResult;
  }

  if (response.status === 409 && saveStatus === 'setup_window_locked') {
    return {
      ...(response.data as unknown as PrematchLoadoutSaveResult),
      kind: 'setup_window_locked'
    } as PrematchLoadoutSaveResult;
  }

  if ([400, 401, 403, 404].includes(response.status)) {
    return mapAccessDenied(response.data);
  }

  throw new Error('Unexpected pre-match save response received from the server.');
}
