/* Purpose: Share typed UC-08 turn-indicator state across API clients, realtime handlers, and React components. */

export type TurnResyncState = 'failed' | 'idle' | 'resyncing';

export interface TurnIndicatorParticipant {
  connectionStatus?: 'connected' | 'disconnected';
  isCurrentTurn: boolean;
  participantId: string;
  playerLabel: string;
  role?: string;
}

export interface TurnIndicatorState {
  activePlayerAvatar: string | null;
  activePlayerId: string;
  activePlayerName: string;
  errorMessage?: string | null;
  expiresAt?: string;
  isPaused: boolean;
  isSpectator: boolean;
  matchId: string;
  participants: TurnIndicatorParticipant[];
  remainingMs: number;
  resyncState: TurnResyncState;
  serverTimestamp: string;
  statusMessage?: string | null;
  turnDurationSeconds?: number;
  turnId: string;
}
