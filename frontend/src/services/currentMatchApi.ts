/* Purpose: Restore the player into their latest match context after login or app reload. */
import { getJson, postJson } from './apiClient';
import type { ProfileSessionContext } from './profileApiClient';

export interface CurrentMatchSummary {
  currentPlayerId: string | null;
  matchId: string;
  matchMode: 'non_ranked' | 'private_lobby' | 'ranked';
  matchStatus: 'active' | 'completed' | 'paused';
  participantId: string;
  turnId: string | null;
}

export interface MatchReconnectSuccess {
  actionEligibility: 'blocked_until_resync';
  kind: 'restored';
  matchId: string;
  participantId: string;
  reconnectStatus: 'restored';
  resyncRequired: true;
}

export interface MatchReconnectRejected {
  actionEligibility?: 'not_allowed';
  kind: 'rejected';
  matchId: string;
  message: string;
  participantId: string;
  reconnectStatus:
    | 'rejected_identity_mismatch'
    | 'rejected_match_not_active'
    | 'rejected_timer_expired';
}

export type MatchReconnectResult = MatchReconnectRejected | MatchReconnectSuccess;

function createProfileHeaders(sessionContext: ProfileSessionContext): Record<string, string> {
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

export function createMatchHeaders(
  sessionContext: ProfileSessionContext,
  participantId: string
): Record<string, string> {
  return {
    ...createProfileHeaders(sessionContext),
    'x-match-participant-id': participantId
  };
}

export async function getCurrentMatch(
  sessionContext: ProfileSessionContext | null
): Promise<CurrentMatchSummary | null> {
  if (!sessionContext) {
    return null;
  }

  const response = await getJson<CurrentMatchSummary | null>(
    '/api/matches/current',
    createProfileHeaders(sessionContext)
  );

  if (response.status === 204) {
    return null;
  }

  if (response.status === 200) {
    return response.data as CurrentMatchSummary;
  }

  throw new Error('Unable to load the current match.');
}

export async function reconnectToCurrentMatch({
  matchId,
  participantId,
  sessionContext
}: {
  matchId: string;
  participantId: string;
  sessionContext: ProfileSessionContext;
}): Promise<MatchReconnectResult> {
  const response = await postJson<MatchReconnectRejected | MatchReconnectSuccess>(
    `/api/matches/${encodeURIComponent(matchId)}/reconnect`,
    {
      participantId
    },
    createMatchHeaders(sessionContext, participantId)
  );

  if (response.status === 200) {
    return {
      ...(response.data as Omit<MatchReconnectSuccess, 'kind'>),
      kind: 'restored'
    };
  }

  if (response.status === 403 || response.status === 409) {
    return {
      ...(response.data as Omit<MatchReconnectRejected, 'kind'>),
      kind: 'rejected'
    };
  }

  throw new Error('Unable to reconnect to the current match.');
}
