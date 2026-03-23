/* Purpose: Fetch authoritative chain snapshots and resync payloads for the chain panel. */

import { getJson } from '../apiClient';
import type { ProfileSessionContext } from '../profileApiClient';
import {
  normalizeChainSnapshot,
  type ChainStateSnapshot
} from './chainViewState';

export interface ChainSnapshotSuccessResult {
  chain: ChainStateSnapshot;
  kind: 'success';
}

export interface ChainSnapshotUnauthorizedResult {
  errorCode: 'match_session_invalid';
  kind: 'unauthorized';
  message: string;
}

export interface ChainSnapshotForbiddenResult {
  errorCode: 'match_submission_forbidden';
  kind: 'forbidden';
  message: string;
}

export interface ChainSnapshotNotFoundResult {
  errorCode: 'chain_snapshot_not_found';
  kind: 'not_found';
  message: string;
}

export type ChainSnapshotResult =
  | ChainSnapshotForbiddenResult
  | ChainSnapshotNotFoundResult
  | ChainSnapshotSuccessResult
  | ChainSnapshotUnauthorizedResult;

function createMatchHeaders(
  participantId: string,
  sessionContext: ProfileSessionContext
): Record<string, string> {
  if (sessionContext.playerType === 'registered_user') {
    return {
      'x-match-participant-id': participantId,
      'x-session-id': sessionContext.sessionId
    };
  }

  return {
    'x-guest-session-id': sessionContext.guestSessionId,
    'x-match-participant-id': participantId,
    'x-player-role': 'guest_user'
  };
}

function encodeReason(reason: string | undefined): string {
  return typeof reason === 'string' && reason.trim().length > 0
    ? encodeURIComponent(reason.trim())
    : 'mismatch';
}

function encodeRequestContext(requestContext: string | undefined): string {
  return requestContext === 'resync' ? 'resync' : 'snapshot';
}

/**
 * Load one authoritative chain snapshot.
 */
export async function getChainSnapshot({
  matchId,
  participantId,
  reason,
  requestContext,
  sessionContext
}: {
  matchId: string;
  participantId: string;
  reason?: 'mismatch' | 'out_of_order' | 'stale' | string;
  requestContext?: 'resync' | 'snapshot';
  sessionContext: ProfileSessionContext;
}): Promise<ChainSnapshotResult> {
  const headers = createMatchHeaders(participantId, sessionContext);
  const response = await getJson<{
    errorCode?: string;
    message?: string;
  } & Partial<ChainStateSnapshot>>(
    `/api/matches/${encodeURIComponent(matchId)}/chain?reason=${encodeReason(reason)}&requestContext=${encodeRequestContext(requestContext)}`,
    headers
  );

  if (response.status === 200) {
    return {
      chain: normalizeChainSnapshot(response.data),
      kind: 'success'
    };
  }

  if (response.status === 401) {
    return {
      errorCode: 'match_session_invalid',
      kind: 'unauthorized',
      message:
        typeof response.data.message === 'string' && response.data.message.trim().length > 0
          ? response.data.message
          : 'A valid match session is required.'
    };
  }

  if (response.status === 403) {
    return {
      errorCode: 'match_submission_forbidden',
      kind: 'forbidden',
      message:
        typeof response.data.message === 'string' && response.data.message.trim().length > 0
          ? response.data.message
          : 'Only an active participant can view this chain.'
    };
  }

  if (response.status === 404) {
    return {
      errorCode: 'chain_snapshot_not_found',
      kind: 'not_found',
      message:
        typeof response.data.message === 'string' && response.data.message.trim().length > 0
          ? response.data.message
          : 'No chain snapshot exists for this match.'
    };
  }

  throw new Error('Unexpected chain snapshot response received from the server.');
}
