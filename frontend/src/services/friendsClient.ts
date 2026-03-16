/* Purpose: Map UC-21 friends backend responses into stable UI-friendly result unions. */
import { deleteJson, getJson, postJson } from './apiClient';
import type {
  FriendRequestPayload,
  FriendsSummaryPayload,
  FriendshipPayload,
  FriendSearchResult
} from '../types/friends';

interface FriendsErrorPayload {
  errorCode: string;
  message: string;
  retryable?: boolean;
}

export interface FriendsErrorResult {
  errorCode: string;
  kind: 'error';
  message: string;
  retryable?: boolean;
}

export interface FriendsSummarySuccessResult extends FriendsSummaryPayload {
  kind: 'success';
}

export interface FriendSearchSuccessResult {
  kind: 'success';
  results: FriendSearchResult[];
}

export interface FriendRequestSuccessResult {
  kind: 'success';
  request: FriendRequestPayload;
}

export interface FriendResponseSuccessResult {
  kind: 'success';
  request: FriendRequestPayload;
}

export interface FriendshipSuccessResult {
  friendship: FriendshipPayload;
  kind: 'success';
}

export interface FriendRemovalSuccessResult {
  kind: 'success';
  removed: true;
}

const errorStatuses = new Set([400, 401, 403, 404, 409, 503]);

function createSessionHeaders(sessionId: string, idempotencyKey?: string): Record<string, string> {
  return {
    ...(idempotencyKey ? { 'idempotency-key': idempotencyKey } : {}),
    'x-session-id': sessionId
  };
}

function mapError(
  status: number,
  payload: FriendsErrorPayload
): FriendsErrorResult | null {
  if (!errorStatuses.has(status)) {
    return null;
  }

  return {
    errorCode: payload.errorCode,
    kind: 'error',
    message: payload.message,
    retryable: payload.retryable
  };
}

/**
 * Load the current friends summary for a registered session.
 */
export async function getFriendsSummary({
  sessionId
}: {
  sessionId: string;
}): Promise<FriendsErrorResult | FriendsSummarySuccessResult> {
  const response = await getJson<FriendsErrorPayload | FriendsSummaryPayload>(
    '/api/friends',
    createSessionHeaders(sessionId)
  );

  if (response.status === 200) {
    return {
      ...(response.data as FriendsSummaryPayload),
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friends summary response received from the server.');
}

/**
 * Search registered users by username.
 */
export async function searchFriendUsers({
  query,
  sessionId
}: {
  query: string;
  sessionId: string;
}): Promise<FriendSearchSuccessResult | FriendsErrorResult> {
  const params = new URLSearchParams({
    q: query
  });
  const response = await getJson<
    FriendsErrorPayload | {
      results: FriendSearchResult[];
    }
  >(`/api/friends/search?${params.toString()}`, createSessionHeaders(sessionId));

  if (response.status === 200) {
    return {
      kind: 'success',
      results: (response.data as { results: FriendSearchResult[] }).results
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friend search response received from the server.');
}

/**
 * Send a friend request to a searched username.
 */
export async function sendFriendRequest({
  idempotencyKey,
  sessionId,
  username
}: {
  idempotencyKey?: string;
  sessionId: string;
  username: string;
}): Promise<FriendRequestSuccessResult | FriendsErrorResult> {
  const response = await postJson<FriendRequestPayload | FriendsErrorPayload>(
    '/api/friends/requests',
    {
      username
    },
    createSessionHeaders(sessionId, idempotencyKey)
  );

  if (response.status === 201) {
    return {
      kind: 'success',
      request: response.data as FriendRequestPayload
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friend request create response received from the server.');
}

/**
 * Accept a pending incoming friend request.
 */
export async function acceptFriendRequest({
  idempotencyKey,
  requestId,
  sessionId
}: {
  idempotencyKey?: string;
  requestId: string;
  sessionId: string;
}): Promise<FriendshipSuccessResult | FriendsErrorResult> {
  const response = await postJson<FriendshipPayload | FriendsErrorPayload>(
    `/api/friends/requests/${requestId}/accept`,
    {},
    createSessionHeaders(sessionId, idempotencyKey)
  );

  if (response.status === 200) {
    return {
      friendship: response.data as FriendshipPayload,
      kind: 'success'
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friend request accept response received from the server.');
}

/**
 * Decline a pending incoming friend request.
 */
export async function declineFriendRequest({
  idempotencyKey,
  requestId,
  sessionId
}: {
  idempotencyKey?: string;
  requestId: string;
  sessionId: string;
}): Promise<FriendResponseSuccessResult | FriendsErrorResult> {
  const response = await postJson<FriendRequestPayload | FriendsErrorPayload>(
    `/api/friends/requests/${requestId}/decline`,
    {},
    createSessionHeaders(sessionId, idempotencyKey)
  );

  if (response.status === 200) {
    return {
      kind: 'success',
      request: response.data as FriendRequestPayload
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friend request decline response received from the server.');
}

/**
 * Remove an existing friend relationship.
 */
export async function removeFriend({
  friendUserId,
  sessionId
}: {
  friendUserId: string;
  sessionId: string;
}): Promise<FriendRemovalSuccessResult | FriendsErrorResult> {
  const response = await deleteJson<
    FriendsErrorPayload | {
      removed: boolean;
    }
  >(`/api/friends/${friendUserId}`, createSessionHeaders(sessionId));

  if (response.status === 200) {
    return {
      kind: 'success',
      removed: true
    };
  }

  const error = mapError(response.status, response.data as FriendsErrorPayload);
  if (error) {
    return error;
  }

  throw new Error('Unexpected friend removal response received from the server.');
}
