/* Purpose: Map private-lobby API responses into stable UI-friendly result unions for UC-17. */
import { deleteJson, postJson } from './apiClient';
import type {
  PrivateLobbyConnectPayload,
  PrivateLobbyErrorResult,
  PrivateLobbyFieldError,
  PrivateLobbyInvitePayload,
  PrivateLobbySettings,
  PrivateLobbySummary
} from '../types/lobby';

interface PrivateLobbyErrorPayload {
  errorCode: string;
  fieldErrors?: PrivateLobbyFieldError[];
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

const errorStatuses = new Set([400, 401, 403, 404, 409, 429, 503]);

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
    '/api/lobbies/private',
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
    `/api/lobbies/private/${lobbyId}/connect`,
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
    `/api/lobbies/private/${lobbyId}/invite/regenerate`,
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
    `/api/lobbies/private/${lobbyId}/participants/${participantId}`,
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
