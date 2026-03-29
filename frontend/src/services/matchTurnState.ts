/* Purpose: Fetch name-friendly turn state and fuzzy player suggestions for active match UIs. */
import { getJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';

export interface MatchTurnStatePlayer {
  canonicalPlayerId: string;
  displayName: string;
}

export interface MatchTurnParticipantState {
  connectionStatus?: 'connected' | 'disconnected';
  isCurrentTurn: boolean;
  participantId: string;
  playerLabel: string;
  role?: string;
}

export interface MatchTurnState {
  activePlayerAvatar?: string | null;
  activePlayerId?: string;
  activePlayerName?: string;
  currentParticipantId: string;
  currentParticipantLabel: string;
  currentPlayer: MatchTurnStatePlayer | null;
  errorMessage?: string | null;
  expiresAt?: string;
  isPaused?: boolean;
  isSpectator?: boolean;
  isCurrentUsersTurn: boolean;
  lastSnapshotAt?: string | null;
  matchId?: string;
  participantPresence?: Array<{
    connectionStatus: 'connected' | 'disconnected';
    participantId: string;
    role: string;
  }>;
  participants: MatchTurnParticipantState[];
  recentPlayers: Array<MatchTurnStatePlayer & { relativeOrder: number }>;
  remainingMs?: number;
  resyncRequestedAt?: string | null;
  resyncState?: 'failed' | 'idle' | 'resyncing';
  serverTimestamp?: string;
  startingPlayer: MatchTurnStatePlayer | null;
  statusMessage?: string | null;
  turnDurationSeconds?: number;
  turnId: string;
}

export interface MatchPlayerSearchCandidate {
  birthYear?: number;
  canonicalPlayerId: string;
  displayName: string;
  position?: string;
  seasonLabel?: string;
  teamDisplayName?: string;
}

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

function buildQueryString(query: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim().length === 0) {
      return;
    }

    searchParams.set(key, String(value));
  });

  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

export async function getMatchTurnState(
  matchId: string,
  sessionContext: MatchSessionContext,
  options: { recentLimit?: number } = {}
): Promise<MatchTurnState> {
  const response = await getJson<MatchTurnState>(
    `/api/matches/${encodeURIComponent(matchId)}/turn-state${buildQueryString({
      recentLimit: options.recentLimit
    })}`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to refresh match turn state.');
}

export async function searchMatchPlayers(
  matchId: string,
  query: string,
  sessionContext: MatchSessionContext,
  options: { limit?: number } = {}
): Promise<MatchPlayerSearchCandidate[]> {
  const response = await getJson<{ candidates: MatchPlayerSearchCandidate[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/player-search${buildQueryString({
      limit: options.limit,
      q: query
    })}`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return Array.isArray(response.data.candidates) ? response.data.candidates : [];
  }

  throw new Error('Unable to search match players.');
}
