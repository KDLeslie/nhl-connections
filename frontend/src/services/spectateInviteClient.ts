/* Purpose: Map UC-20 spectate-invite backend responses into stable UI-friendly result unions. */
import { getJson, postJson } from './apiClient';
import type {
  SpectateInviteAcceptPayload,
  SpectateInviteableFriend,
  SpectateInviteErrorResult,
  ReceivedSpectateInvite,
  SpectateInviteStatus
} from '../types/spectate';

interface SpectateInviteErrorPayload {
  errorCode: string;
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

export interface SpectateInviteFriendsSuccessResult {
  friends: SpectateInviteableFriend[];
  kind: 'success';
  matchId: string;
}

export interface SpectateInviteCreateSuccessResult {
  invites: SpectateInviteStatus[];
  kind: 'success';
  matchId: string;
}

export interface SpectateInviteAcceptSuccessResult {
  invite: SpectateInviteAcceptPayload;
  kind: 'success';
}

export interface ReceivedSpectateInvitesSuccessResult {
  invites: ReceivedSpectateInvite[];
  kind: 'success';
}

const errorStatuses = new Set([400, 401, 403, 404, 409, 503]);

function createSessionHeaders(sessionId: string): Record<string, string> {
  return {
    'x-session-id': sessionId
  };
}

function mapError(
  status: number,
  payload: SpectateInviteErrorPayload
): SpectateInviteErrorResult | null {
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
 * Load the inviteable friends list for one active match spectate flow.
 */
export async function getSpectateInviteFriends({
  matchId,
  sessionId
}: {
  matchId: string;
  sessionId: string;
}): Promise<SpectateInviteErrorResult | SpectateInviteFriendsSuccessResult> {
  const response = await getJson<
    { friends: SpectateInviteableFriend[]; matchId: string } | SpectateInviteErrorPayload
  >(
    `/api/matches/${encodeURIComponent(matchId)}/spectate-friends`,
    createSessionHeaders(sessionId)
  );

  if (response.status === 200) {
    return {
      friends: (response.data as { friends: SpectateInviteableFriend[]; matchId: string }).friends,
      kind: 'success',
      matchId: (response.data as { friends: SpectateInviteableFriend[]; matchId: string }).matchId
    };
  }

  const error = mapError(response.status, response.data as SpectateInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected spectate invite friend-list response received from the server.');
}

/**
 * Load the current user's received spectate invites.
 */
export async function getReceivedSpectateInvites({
  sessionId
}: {
  sessionId: string;
}): Promise<ReceivedSpectateInvitesSuccessResult | SpectateInviteErrorResult> {
  const response = await getJson<
    { invites: ReceivedSpectateInvite[] } | SpectateInviteErrorPayload
  >(
    '/api/spectate-invites',
    createSessionHeaders(sessionId)
  );

  if (response.status === 200) {
    return {
      invites: (response.data as { invites: ReceivedSpectateInvite[] }).invites,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as SpectateInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected received spectate invites response received from the server.');
}

/**
 * Create one or more spectate invites for an active match.
 */
export async function createSpectateInvites({
  friendUserIds,
  matchId,
  sessionId
}: {
  friendUserIds: string[];
  matchId: string;
  sessionId: string;
}): Promise<SpectateInviteCreateSuccessResult | SpectateInviteErrorResult> {
  const response = await postJson<
    { invites: SpectateInviteStatus[]; matchId: string } | SpectateInviteErrorPayload
  >(
    `/api/matches/${encodeURIComponent(matchId)}/spectate-invites`,
    {
      friendUserIds
    },
    createSessionHeaders(sessionId)
  );

  if (response.status === 200) {
    return {
      invites: (response.data as { invites: SpectateInviteStatus[]; matchId: string }).invites,
      kind: 'success',
      matchId: (response.data as { invites: SpectateInviteStatus[]; matchId: string }).matchId
    };
  }

  const error = mapError(response.status, response.data as SpectateInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected spectate invite create response received from the server.');
}

/**
 * Accept one spectate invite for the current registered session.
 */
export async function acceptSpectateInvite({
  inviteId,
  matchId,
  sessionId
}: {
  inviteId: string;
  matchId: string;
  sessionId: string;
}): Promise<SpectateInviteAcceptSuccessResult | SpectateInviteErrorResult> {
  const response = await postJson<SpectateInviteAcceptPayload | SpectateInviteErrorPayload>(
    `/api/matches/${encodeURIComponent(matchId)}/spectate-invites/${encodeURIComponent(inviteId)}/accept`,
    {},
    createSessionHeaders(sessionId)
  );

  if (response.status === 200) {
    return {
      invite: response.data as SpectateInviteAcceptPayload,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as SpectateInviteErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected spectate invite accept response received from the server.');
}
