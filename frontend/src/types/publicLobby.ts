/* Purpose: Define shared UC-18 public-lobby request, response, and UI state types. */

export type PublicLobbyRuleVariant =
  | 'captains_pick'
  | 'hidden_captain'
  | 'sudden_death'
  | 'team_shuffle';

export type PublicLobbyNoLobbyOption =
  | 'continue_search'
  | 'create_new_lobby'
  | 'return_main_menu';

export interface PublicLobbyFieldError {
  field: string;
  message: string;
  reason: string;
}

export interface PublicLobbySettings {
  maxPlayers: number;
  powerupSlotsPerPlayer?: number;
  ruleVariants: PublicLobbyRuleVariant[];
  timerRules: 'blitz' | 'rapid' | 'standard';
}

export interface PublicLobbyMatchmakingPreferences {
  region: string;
  settings: PublicLobbySettings;
}

export interface PublicLobbyStateParticipant {
  displayName: string;
  participantId: string;
  ready: boolean;
}

export interface PublicLobbyStateSnapshot {
  autoStartCountdownSecondsRemaining?: number | null;
  capturedAt: string;
  lobbyId: string;
  lobbyStatus?: 'closed' | 'filling' | 'in_progress' | 'open';
  participants: PublicLobbyStateParticipant[];
  readyStatus: Record<string, boolean>;
  settings: PublicLobbySettings;
  stateVersion: number;
}

export interface PublicLobbyAssignment {
  assignmentId: string;
  connectToken: string;
  idempotencyWindowSeconds: number;
  lobbyId: string;
  participantId: string;
  stateSnapshot: PublicLobbyStateSnapshot;
}

export interface PublicLobbyAssignedResult {
  assignment: PublicLobbyAssignment;
  kind: 'assigned';
}

export interface PublicLobbyNoLobbyResult {
  kind: 'no_lobby';
  message: string;
  options: PublicLobbyNoLobbyOption[];
}

export interface PublicLobbyRetryingResult {
  kind: 'retrying';
  message: string;
  retryAfterSeconds: number;
}

export interface PublicLobbyLateJoinDeniedResult {
  kind: 'late_join_denied';
  message: string;
}

export interface PublicLobbyErrorResult {
  continuationHint?: 'continue_as_guest';
  errorCode: string;
  fieldErrors?: PublicLobbyFieldError[];
  kind: 'error';
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

export type PublicLobbyJoinResult =
  | PublicLobbyAssignedResult
  | PublicLobbyErrorResult
  | PublicLobbyLateJoinDeniedResult
  | PublicLobbyNoLobbyResult
  | PublicLobbyRetryingResult;
