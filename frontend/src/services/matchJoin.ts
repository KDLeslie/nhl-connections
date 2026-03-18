/* Purpose: Provide the frontend UC-05 join-flow API client abstraction for random and private joins. */
import type { ProfileSessionContext } from './profileApiClient';
import { postJson } from './apiClient';

export type JoinMode = 'private' | 'random';

export interface JoinMatchAccepted {
  currentPlayerId?: string | null;
  matchId: string;
  matchStatus: 'forming' | 'active' | 'paused';
  playerSlotId: string;
  realtimeEndpoint: string;
  sessionType: 'guest' | 'registered';
  status: 'accepted';
  turnId?: string;
}

export interface JoinMatchRejected {
  message: string;
  options?: string[];
  reason:
    | 'invalid_code'
    | 'lobby_full'
    | 'timeout'
    | 'late_join_disallowed'
    | 'connection_failed'
    | 'duplicate_request';
  retryable?: boolean;
  status: 'rejected';
}

export type MatchJoinResult = JoinMatchAccepted | JoinMatchRejected;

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

/**
 * Execute one match-join request.
 */
export async function joinMatch({
  clientSessionId,
  lobbyCode,
  matchType,
  sessionContext
}: {
  clientSessionId?: string;
  lobbyCode?: string;
  matchType: JoinMode;
  sessionContext: ProfileSessionContext | null;
}): Promise<MatchJoinResult> {
  if (!sessionContext) {
    return {
      message: 'Start a guest session or log in before joining a match.',
      reason: 'connection_failed',
      status: 'rejected'
    };
  }

  const response = await postJson<JoinMatchAccepted | JoinMatchRejected>(
    '/api/matches/join',
    {
      clientSessionId,
      lobbyCode,
      matchType
    },
    createJoinHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data as JoinMatchAccepted;
  }

  if ([400, 409].includes(response.status)) {
    return response.data as JoinMatchRejected;
  }

  throw new Error('Unexpected join-match response received from the server.');
}
