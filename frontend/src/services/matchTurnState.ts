/* Purpose: Fetch name-friendly turn state and fuzzy player suggestions for active match UIs. */
import { getJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';

export interface MatchTurnStatePlayer {
  canonicalPlayerId: string;
  displayName: string;
}

export interface MatchTurnParticipantState {
  isCurrentTurn: boolean;
  participantId: string;
  playerLabel: string;
}

export interface MatchTurnState {
  currentParticipantId: string;
  currentParticipantLabel: string;
  currentPlayer: MatchTurnStatePlayer | null;
  isCurrentUsersTurn: boolean;
  participants: MatchTurnParticipantState[];
  recentPlayers: Array<MatchTurnStatePlayer & { relativeOrder: number }>;
  startingPlayer: MatchTurnStatePlayer | null;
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
