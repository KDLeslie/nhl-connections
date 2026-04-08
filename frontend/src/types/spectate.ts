/* Purpose: Define shared spectate-invite request, response, and UI types for UC-20. */

export interface SpectateInviteErrorResult {
  errorCode: string;
  kind: 'error';
  message: string;
  retryAfterSeconds?: number;
  retryable?: boolean;
}

export interface SpectateInviteableFriend {
  activeInviteStatus:
    | 'accepted'
    | 'delivered'
    | 'expired'
    | 'failed'
    | 'queued'
    | 'rejected'
    | null;
  displayName: string;
  inviteState: 'already_invited' | 'already_spectating' | 'available' | 'retry_available';
  isOnline: boolean;
  lastSeenAt: string | null;
  userId: string;
}

export interface SpectateInviteStatus {
  deliveryChannel?: 'in_app' | 'mixed' | 'push';
  deliveryStatus?: 'delivered' | 'failed' | 'queued';
  expiresAt: string;
  friendUserId: string;
  inviteId: string;
  matchId: string;
  senderUserId: string;
  status: 'accepted' | 'delivered' | 'expired' | 'failed' | 'queued' | 'rejected';
}

export interface ReceivedSpectateInvite {
  deliveryChannel?: 'in_app' | 'mixed' | 'push';
  deliveryStatus?: 'delivered' | 'failed' | 'queued';
  expiresAt: string;
  inviteId: string;
  matchId: string;
  senderDisplayName: string;
  senderUserId: string;
  sentAt: string;
  status: 'accepted' | 'delivered' | 'expired' | 'failed' | 'queued' | 'rejected';
}

export interface SpectatorMatchState {
  activeTurnParticipantId: string;
  chainPlayerIds: string[];
  currentPlayerId: string;
  matchId: string;
  participants: Array<{
    participantId: string;
    role: 'guest_user' | 'registered_user';
  }>;
  status: string;
  turnId: string;
  turnSequence: number;
}

export interface SpectateInviteAcceptPayload {
  connected: boolean;
  inviteId: string;
  matchId: string;
  spectatorUserId: string;
  status: 'accepted';
  synchronizedState?: SpectatorMatchState | null;
}
