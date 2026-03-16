/* Purpose: Map UC-19 lobby-invite backend responses into stable UI-friendly result unions. */
import { getJson, postJson } from './apiClient';
import type {
  InviteableLobbyFriend,
  LobbyInviteAcceptPayload,
  LobbyInviteErrorResult,
  LobbyInviteStatus,
  ReceivedLobbyInvite
} from '../types/lobby';

interface LobbyInviteErrorPayload {
  errorCode: string;
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

const errorStatuses = new Set([400, 401, 403, 404, 409, 410, 429, 503]);

function mapError(
  status: number,
  payload: LobbyInviteErrorPayload
): LobbyInviteErrorResult | null {
  if (!errorStatuses.has(status)) {
    return null;
  }

  return {
    errorCode: payload.errorCode,
    kind: 'error',
    message: payload.message,
    retryAfterSeconds: payload.retryAfterSeconds,
    retryable: payload.retryable
  };
}

/**
 * Load the current user's actionable private-lobby invites.
 */
export async function getReceivedLobbyInvites({
  sessionId
}: {
  sessionId: string;
}): Promise<LobbyInviteErrorResult | { invites: ReceivedLobbyInvite[]; kind: 'success' }> {
  const response = await getJson<{ invites: ReceivedLobbyInvite[] } | LobbyInviteErrorPayload>(
    '/api/lobby-invites/received',
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      invites: (response.data as { invites: ReceivedLobbyInvite[] }).invites,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as LobbyInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected received lobby invites response received from the server.');
}

/**
 * Load the inviteable friend list for a private lobby.
 */
export async function getLobbyInviteFriends({
  lobbyId,
  sessionId
}: {
  lobbyId: string;
  sessionId: string;
}): Promise<LobbyInviteErrorResult | { friends: InviteableLobbyFriend[]; kind: 'success' }> {
  const response = await getJson<{ friends: InviteableLobbyFriend[] } | LobbyInviteErrorPayload>(
    `/api/lobbies/${lobbyId}/friends`,
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      friends: (response.data as { friends: InviteableLobbyFriend[] }).friends,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as LobbyInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected lobby invite friend-list response received from the server.');
}

/**
 * Create one or more friend invites for a private lobby.
 */
export async function createLobbyInvites({
  friendIds,
  lobbyId,
  message,
  sessionId
}: {
  friendIds: string[];
  lobbyId: string;
  message?: string;
  sessionId: string;
}): Promise<LobbyInviteErrorResult | { invites: LobbyInviteStatus[]; kind: 'success' }> {
  const response = await postJson<{ invites: LobbyInviteStatus[] } | LobbyInviteErrorPayload>(
    `/api/lobbies/${lobbyId}/invites`,
    {
      friendIds,
      ...(message ? { message } : {})
    },
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 201) {
    return {
      invites: (response.data as { invites: LobbyInviteStatus[] }).invites,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as LobbyInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected lobby invite create response received from the server.');
}

/**
 * Accept a lobby invite for the current registered player session.
 */
export async function acceptLobbyInvite({
  inviteId,
  lobbyId,
  sessionId
}: {
  inviteId: string;
  lobbyId: string;
  sessionId: string;
}): Promise<LobbyInviteErrorResult | { invite: LobbyInviteAcceptPayload; kind: 'success' }> {
  const response = await postJson<LobbyInviteAcceptPayload | LobbyInviteErrorPayload>(
    `/api/lobbies/${lobbyId}/invites/${inviteId}/accept`,
    {},
    {
      'x-session-id': sessionId
    }
  );

  if (response.status === 200) {
    return {
      invite: response.data as LobbyInviteAcceptPayload,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as LobbyInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected lobby invite accept response received from the server.');
}
