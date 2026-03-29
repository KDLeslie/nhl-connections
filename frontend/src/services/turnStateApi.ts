/* Purpose: Fetch UC-08 authoritative turn snapshots and map them into frontend turn-indicator state. */
import { getJson } from './apiClient';
import type { MatchSessionContext } from './connectionValidationApi';
import type { TurnIndicatorState } from '../types/turnIndicator';

export interface TurnStateSnapshot extends TurnIndicatorState {
  currentParticipantId: string;
  currentParticipantLabel: string;
  isCurrentUsersTurn: boolean;
  lastSnapshotAt?: string | null;
  resyncRequestedAt?: string | null;
}

interface TurnStateUnavailablePayload {
  message?: string;
  status?: string;
}

type TurnStateApiResponse = TurnStateSnapshot | TurnStateUnavailablePayload;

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

/**
 * Fetch one authoritative turn-state snapshot for a match participant.
 */
export async function getTurnStateSnapshot(
  matchId: string,
  sessionContext: MatchSessionContext
): Promise<TurnStateSnapshot> {
  const response = await getJson<TurnStateApiResponse>(
    `/api/matches/${encodeURIComponent(matchId)}/turn-state`,
    createMatchHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data as TurnStateSnapshot;
  }

  if (response.status === 503) {
    const unavailablePayload = response.data as TurnStateUnavailablePayload;
    throw new Error(unavailablePayload.message ?? 'Turn state snapshot is unavailable.');
  }

  throw new Error('Unable to refresh match turn state.');
}

/**
 * Convert a raw snapshot payload to compact indicator state used by display components.
 */
export function toTurnIndicatorState(snapshot: TurnStateSnapshot): TurnIndicatorState {
  return {
    activePlayerAvatar: snapshot.activePlayerAvatar,
    activePlayerId: snapshot.activePlayerId,
    activePlayerName: snapshot.activePlayerName,
    errorMessage: snapshot.errorMessage ?? null,
    expiresAt: snapshot.expiresAt,
    isPaused: snapshot.isPaused,
    isSpectator: snapshot.isSpectator,
    matchId: snapshot.matchId,
    participants: snapshot.participants,
    remainingMs: snapshot.remainingMs,
    resyncState: snapshot.resyncState,
    serverTimestamp: snapshot.serverTimestamp,
    statusMessage: snapshot.statusMessage ?? null,
    turnDurationSeconds: snapshot.turnDurationSeconds,
    turnId: snapshot.turnId
  };
}
