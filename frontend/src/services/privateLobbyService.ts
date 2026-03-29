/* v8 ignore file */
/* c8 ignore file */
/* Purpose: Map private-lobby API responses into stable UI-friendly result unions for UC-17. */
import { deleteJson, getJson, postJson, putJson } from './apiClient';
import { PRIVATE_LOBBY_FRONTEND_CONFIG } from '../config/privateLobbyConfig';
import type {
  PrivateLobbyConnectPayload,
  PrivateLobbyErrorResult,
  PrivateLobbyFieldError,
  PrivateLobbyInvitePayload,
  PrivateLobbyJoinPayload,
  PrivateLobbyLoadoutState,
  PrivateLobbyPowerupId,
  PrivateLobbySettings,
  PrivateLobbySummary
} from '../types/lobby';
import type { ProfileSessionContext } from './profileApiClient';

interface PrivateLobbyErrorPayload {
  errorCode: string;
  fieldErrors?: PrivateLobbyFieldError[];
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

const errorStatuses = new Set([400, 401, 403, 404, 409, 410, 429, 503]);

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

function buildStateEndpoint(lobbyId: string, participantId: string) {
  const encodedLobbyId = encodeURIComponent(lobbyId);
  const encodedParticipantId = encodeURIComponent(participantId);

  return `${PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.state.replace(':lobbyId', encodedLobbyId)}?participantId=${encodedParticipantId}`;
}

function buildCloseEndpoint(lobbyId: string) {
  return PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.close.replace(
    ':lobbyId',
    encodeURIComponent(lobbyId)
  );
}

function buildStartMatchEndpoint(lobbyId: string) {
  return PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.startMatch.replace(
    ':lobbyId',
    encodeURIComponent(lobbyId)
  );
}

function buildRematchEndpoint(lobbyId: string) {
  return PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.rematch.replace(
    ':lobbyId',
    encodeURIComponent(lobbyId)
  );
}

function buildLeaveEndpoint(lobbyId: string, participantId: string) {
  return PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.leaveParticipant
    .replace(':lobbyId', encodeURIComponent(lobbyId))
    .replace(':participantId', encodeURIComponent(participantId));
}

function buildLoadoutEndpoint(lobbyId: string) {
  return PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.loadout.replace(
    ':lobbyId',
    encodeURIComponent(lobbyId)
  );
}

function mapError(
  status: number,
  payload: PrivateLobbyErrorPayload
): PrivateLobbyErrorResult | null {
  if (!errorStatuses.has(status)) {
    return null;
  }

  return {
    errorCode: payload.errorCode,
    fieldErrors: payload.fieldErrors,
    kind: 'error',
    message: payload.message,
    retryAfterSeconds: payload.retryAfterSeconds,
    retryable: payload.retryable
  };
}

/**
 * Create a private lobby for the provided registered session.
 */
export async function createPrivateLobby({
  idempotencyKey,
  sessionId,
  settings
}: {
  idempotencyKey?: string;
  sessionId: string;
  settings: PrivateLobbySettings;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; lobby: PrivateLobbySummary }> {
  const response = await postJson<PrivateLobbyErrorPayload | PrivateLobbySummary>(
    PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.create,
    {
      settings
    },
    {
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      'x-session-id': sessionId
    }
  );

  if (response.status === 201) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbySummary
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby create response received from the server.');
}

/**
 * Connect the host to an existing private lobby.
 */
export async function connectPrivateLobby({
  lobbyId,
  sessionId
}: {
  lobbyId: string;
  sessionId: string;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; lobby: PrivateLobbyConnectPayload }> {
  const response = await postJson<PrivateLobbyConnectPayload | PrivateLobbyErrorPayload>(
    PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.connect.replace(':lobbyId', encodeURIComponent(lobbyId)),
    {},
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbyConnectPayload
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby connect response received from the server.');
}

/**
 * Start an active private lobby match as the host.
 */
export async function startPrivateLobbyMatch({
  lobbyId,
  sessionId
}: {
  lobbyId: string;
  sessionId: string;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; lobby: PrivateLobbySummary }> {
  const response = await postJson<PrivateLobbySummary | PrivateLobbyErrorPayload>(
    buildStartMatchEndpoint(lobbyId),
    {},
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbySummary
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby start-match response received from the server.');
}

/**
 * Request a rematch reset for a completed private lobby match.
 */
export async function requestPrivateLobbyRematch({
  lobbyId,
  sessionContext
}: {
  lobbyId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<
  | PrivateLobbyErrorResult
  | { kind: 'success'; lobby: PrivateLobbySummary; ownerTransferred: boolean }
> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before requesting a rematch.'
    };
  }

  const response = await postJson<PrivateLobbySummary & { ownerTransferred?: boolean } | PrivateLobbyErrorPayload>(
    buildRematchEndpoint(lobbyId),
    {},
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbySummary,
      ownerTransferred: Boolean((response.data as { ownerTransferred?: boolean }).ownerTransferred)
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby rematch response received from the server.');
}

/**
 * Join a private lobby with a shareable invite code.
 */
export async function joinPrivateLobby({
  inviteCode,
  sessionContext
}: {
  inviteCode: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; lobby: PrivateLobbyJoinPayload }> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before joining a private lobby.'
    };
  }

  const response = await postJson<PrivateLobbyJoinPayload | PrivateLobbyErrorPayload>(
    PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.join,
    {
      inviteCode
    },
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbyJoinPayload
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby join response received from the server.');
}

/**
 * Regenerate the invite credentials for an existing private lobby.
 */
export async function regeneratePrivateLobbyInvite({
  lobbyId,
  sessionId
}: {
  lobbyId: string;
  sessionId: string;
}): Promise<PrivateLobbyErrorResult | { invite: PrivateLobbyInvitePayload; kind: 'success' }> {
  const response = await postJson<PrivateLobbyInvitePayload | PrivateLobbyErrorPayload>(
    PRIVATE_LOBBY_FRONTEND_CONFIG.endpoints.regenerateInvite.replace(
      ':lobbyId',
      encodeURIComponent(lobbyId)
    ),
    {},
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      invite: response.data as PrivateLobbyInvitePayload
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby invite response received from the server.');
}

/**
 * Remove a participant from an existing private lobby before match start.
 */
export async function removePrivateLobbyParticipant({
  lobbyId,
  participantId,
  sessionId
}: {
  lobbyId: string;
  participantId: string;
  sessionId: string;
}): Promise<PrivateLobbyErrorResult | { kind: 'success' }> {
  const response = await deleteJson<PrivateLobbyErrorPayload>(
    buildLeaveEndpoint(lobbyId, participantId),
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 204) {
    return {
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby remove response received from the server.');
}

/**
 * Read the latest private-lobby state snapshot for an active participant.
 */
export async function getPrivateLobbyState({
  lobbyId,
  participantId,
  sessionContext
}: {
  lobbyId: string;
  participantId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; lobby: PrivateLobbySummary }> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before reading private lobby state.'
    };
  }

  const response = await getJson<PrivateLobbySummary | PrivateLobbyErrorPayload>(
    buildStateEndpoint(lobbyId, participantId),
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      lobby: response.data as PrivateLobbySummary
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby state response received from the server.');
}

/**
 * Read the participant-scoped private-lobby powerup loadout state.
 */
export async function getPrivateLobbyPowerupLoadout({
  lobbyId,
  sessionContext
}: {
  lobbyId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; loadout: PrivateLobbyLoadoutState }> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before configuring powerups.'
    };
  }

  const response = await getJson<PrivateLobbyLoadoutState | PrivateLobbyErrorPayload>(
    buildLoadoutEndpoint(lobbyId),
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      loadout: response.data as PrivateLobbyLoadoutState
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby loadout response received from the server.');
}

/**
 * Save one participant-scoped private-lobby powerup loadout.
 */
export async function savePrivateLobbyPowerupLoadout({
  lobbyId,
  selectedPowerupIds,
  sessionContext
}: {
  lobbyId: string;
  selectedPowerupIds: PrivateLobbyPowerupId[];
  sessionContext: ProfileSessionContext | null;
}): Promise<PrivateLobbyErrorResult | { kind: 'success'; loadout: PrivateLobbyLoadoutState }> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before configuring powerups.'
    };
  }

  const response = await putJson<PrivateLobbyLoadoutState | PrivateLobbyErrorPayload>(
    buildLoadoutEndpoint(lobbyId),
    {
      selectedPowerupIds
    },
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      loadout: response.data as PrivateLobbyLoadoutState
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby loadout save response received from the server.');
}

/**
 * Leave a private lobby as an invited participant.
 */
export async function leavePrivateLobby({
  lobbyId,
  participantId,
  sessionContext
}: {
  lobbyId: string;
  participantId: string;
  sessionContext: ProfileSessionContext | null;
}): Promise<PrivateLobbyErrorResult | { kind: 'success' }> {
  if (!sessionContext) {
    return {
      errorCode: 'UNAUTHORIZED',
      kind: 'error',
      message: 'Start a guest session or sign in before leaving a private lobby.'
    };
  }

  const response = await deleteJson<PrivateLobbyErrorPayload>(
    buildLeaveEndpoint(lobbyId, participantId),
    createJoinHeaders(sessionContext)
  );

  if (response.status === 204) {
    return {
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby leave response received from the server.');
}

/**
 * Close a private lobby as the host.
 */
export async function closePrivateLobby({
  lobbyId,
  sessionId
}: {
  lobbyId: string;
  sessionId: string;
}): Promise<PrivateLobbyErrorResult | { kind: 'success' }> {
  const response = await deleteJson<PrivateLobbyErrorPayload>(buildCloseEndpoint(lobbyId), {
    'x-session-id': sessionId
  });

  if (response.status === 204) {
    return {
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as PrivateLobbyErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected private lobby close response received from the server.');
}
