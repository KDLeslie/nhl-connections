/* Purpose: Define shared private-lobby request, response, UI, and event types for UC-17. */
import type { SpectatorMatchState } from './spectate';

export const privateLobbyRuleVariants = [
  {
    label: 'Captains Pick',
    value: 'captains_pick'
  },
  {
    label: 'Hidden Captain',
    value: 'hidden_captain'
  },
  {
    label: 'Sudden Death',
    value: 'sudden_death'
  },
  {
    label: 'Team Shuffle',
    value: 'team_shuffle'
  }
] as const;

export type PrivateLobbyRuleVariant = (typeof privateLobbyRuleVariants)[number]['value'];

export interface PrivateLobbySettings {
  matchTimerMinutes?: number;
  maxPlayers: number;
  ruleVariants?: PrivateLobbyRuleVariant[];
  turnTimerSeconds?: number;
}

export interface PrivateLobbyParticipant {
  joinedAt: string;
  participantId: string;
  playerLabel: string;
  removedAt: string | null;
  role: 'host' | 'invited';
}

export interface PrivateLobbySummary {
  graceWindowSeconds: number;
  hostParticipantId: string;
  idempotencyWindowSeconds: number;
  inviteCode: string;
  inviteExpiresAt: string;
  inviteLink: string;
  lobbyId: string;
  matchStartedAt?: string | null;
  participants: PrivateLobbyParticipant[];
  settings: Required<PrivateLobbySettings>;
  status: 'active' | 'expired' | 'pending';
  visibility: 'private';
}

export interface PrivateLobbyConnectPayload {
  connectedAt: string;
  hostParticipantId: string;
  lobbyId: string;
  matchStartedAt?: string | null;
  participants: PrivateLobbyParticipant[];
  recoverable: boolean;
  status: 'active';
}

export interface PrivateLobbyJoinPayload {
  connectedAt: string | null;
  hostParticipantId: string;
  lobbyId: string;
  matchStartedAt?: string | null;
  participantId: string;
  participants: PrivateLobbyParticipant[];
  settings: Required<PrivateLobbySettings>;
  status: 'active' | 'pending';
  visibility: 'private';
}

export interface PrivateLobbyInvitePayload {
  invalidatedPrevious: true;
  inviteCode: string;
  inviteExpiresAt: string;
  inviteLink: string;
  lobbyId: string;
}

export interface PrivateLobbyFieldError {
  field: string;
  message: string;
  reason: string;
}

export interface PrivateLobbyErrorResult {
  errorCode: string;
  fieldErrors?: PrivateLobbyFieldError[];
  kind: 'error';
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

export interface LobbyInviteErrorResult {
  errorCode: string;
  kind: 'error';
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

export interface InviteableLobbyFriend {
  activeInviteStatus: 'accepted' | 'delivered' | 'failed' | 'pending' | null;
  displayName: string;
  inviteState: 'already_in_lobby' | 'already_invited' | 'available' | 'retry_available';
  lastSeenAt: string | null;
  onlineStatus: 'offline' | 'online';
  playerId: string;
}

export interface LobbyInviteStatus {
  deliveryChannel?: 'in_app' | 'push';
  expiresAt: string;
  friendId: string;
  inviteId: string;
  status: 'delivered' | 'failed' | 'pending';
}

export interface ReceivedLobbyInvite {
  expiresAt: string;
  inviteCode: string;
  inviteId: string;
  inviteLink: string;
  inviterDisplayName: string;
  lobbyId: string;
  message: string | null;
  opensAsSpectator?: boolean;
  reservationExpiresAt: string | null;
  sentAt: string;
  status: 'accepted' | 'delivered' | 'pending';
}

export interface LobbyInviteAcceptPayload {
  inviteCode: string;
  inviteId: string;
  inviteLink: string;
  joinStatus: 'connecting' | 'joined' | 'spectating';
  lobbyId: string;
  matchId?: string;
  reservationExpiresAt: string | null;
  spectatorState?: SpectatorMatchState | null;
}

export interface PrivateLobbySuccessResult<TPayload> {
  kind: 'success';
  payload: TPayload;
}

export type PrivateLobbyBannerKind =
  | 'closed'
  | 'connected'
  | 'creating'
  | 'grace_window'
  | 'idle'
  | 'invite_regenerated'
  | 'needs_auth'
  | 'participant_removed'
  | 'recoverable_error';

export type LobbyClientEvent =
  | {
      lobbyId: string;
      payload: {
        lobbyId: string;
      };
      type: 'lobby.created';
    }
  | {
      lobbyId: string;
      payload: {
        inviteCode: string;
        lobbyId: string;
      };
      type: 'lobby.invite_regenerated';
    }
  | {
      lobbyId: string;
      payload: {
        lobbyId: string;
        participantId: string;
      };
      type: 'lobby.participant_removed';
    }
  | {
      lobbyId: string;
      payload: {
        lobbyId: string;
        message?: string;
        retryAfterSeconds?: number;
      };
      type: 'lobby.connection_failed';
    };
