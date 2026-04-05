/* Purpose: Fetch spectator-safe turn state, chain snapshots, evidence, and realtime events for UC-22. */
import { getJson } from './apiClient';
import type {
  ChainExplanationDetail,
  ChainValidationDetail
} from './chain/chainViewState';
import type { MatchPowerupFeedbackHistoryEntry } from './matchPowerupFeedbackTypes';
import type { MatchTurnState } from './matchTurnState';
import type { OpponentPowerupUsageReviewRecord } from './opponentPowerupUsageTypes';

export interface RegisteredSpectatorSessionContext {
  playerType: 'registered_user';
  sessionId: string;
}

export interface GuestSpectatorSessionContext {
  guestSessionId: string;
  playerType: 'guest_user';
}

export type SpectatorSessionContext =
  | GuestSpectatorSessionContext
  | RegisteredSpectatorSessionContext;

export interface SpectatorChainEntry {
  createdAt?: string;
  entryId?: string;
  entryIndex: number;
  explanationDetail?: ChainExplanationDetail | null;
  playerId?: string;
  playerName: string;
  submittedAt?: string | null;
  submittedByParticipantId?: string | null;
  validationDetail?: ChainValidationDetail | null;
  validationDetailId?: string | null;
}

export interface SpectatorChainSnapshot {
  entries?: SpectatorChainEntry[];
  lastEntryIndex?: number;
  lastUpdatedAt?: string;
  matchId: string;
  message?: string;
  snapshotVersion: number;
  visibilityStatus: 'available' | 'restricted_live' | 'unavailable';
}

export interface SpectatorChainEvidence {
  entryIndex: number;
  season: string;
  teamName: string;
}

export interface SpectatorPowerupFeed {
  feedbackHistory: MatchPowerupFeedbackHistoryEntry[];
  matchId: string;
  opponentUsageReviewRecords: OpponentPowerupUsageReviewRecord[];
}

export interface SpectatorChainErrorEvent {
  eventType: 'chain.error';
  payload: {
    errorCode: string;
    matchId: string;
    message: string;
    retryAfterSeconds?: number;
    retryable?: boolean;
  };
}

export interface SpectatorChainRestrictedEvent {
  eventType: 'chain.restricted';
  payload: {
    matchId: string;
    message: string;
    visibilityStatus: 'restricted_live';
  };
}

export interface SpectatorChainSnapshotEvent {
  eventType: 'chain.snapshot';
  payload: SpectatorChainSnapshot & {
    correlationId?: string;
  };
}

export interface SpectatorChainUpdateEvent {
  eventType: 'chain.update';
  payload: {
    entry: SpectatorChainEntry;
    matchId: string;
  };
}

export interface SpectatorChainResyncRequiredEvent {
  eventType: 'chain.resync_required';
  payload: {
    matchId: string;
    reason: string;
    snapshotVersion?: number;
  };
}

export type SpectatorChainRealtimeEvent =
  | SpectatorChainErrorEvent
  | SpectatorChainRestrictedEvent
  | SpectatorChainResyncRequiredEvent
  | SpectatorChainSnapshotEvent
  | SpectatorChainUpdateEvent;

function buildSpectatorHeaders(sessionContext: SpectatorSessionContext): Record<string, string> {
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

export async function getSpectatorTurnState(
  matchId: string,
  sessionContext: SpectatorSessionContext,
  options: { recentLimit?: number } = {}
): Promise<MatchTurnState> {
  const response = await getJson<MatchTurnState>(
    `/api/matches/${encodeURIComponent(matchId)}/spectator/turn-state${buildQueryString({
      recentLimit: options.recentLimit
    })}`,
    buildSpectatorHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to refresh spectator turn state.');
}

export async function getSpectatorChainSnapshot(
  matchId: string,
  sessionContext: SpectatorSessionContext
): Promise<SpectatorChainSnapshot> {
  const response = await getJson<SpectatorChainSnapshot>(
    `/api/matches/${encodeURIComponent(matchId)}/spectator/chain`,
    buildSpectatorHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to load the spectator chain.');
}

export async function getSpectatorChainEvidence(
  matchId: string,
  entryIndex: number,
  sessionContext: SpectatorSessionContext
): Promise<SpectatorChainEvidence> {
  const response = await getJson<SpectatorChainEvidence>(
    `/api/matches/${encodeURIComponent(matchId)}/spectator/chain/links/${entryIndex}/evidence`,
    buildSpectatorHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to load spectator chain evidence.');
}

export async function getSpectatorPowerupFeed(
  matchId: string,
  sessionContext: SpectatorSessionContext
): Promise<SpectatorPowerupFeed> {
  const response = await getJson<SpectatorPowerupFeed>(
    `/api/matches/${encodeURIComponent(matchId)}/spectator/powerups/feed`,
    buildSpectatorHeaders(sessionContext)
  );

  if (response.status === 200) {
    return response.data;
  }

  throw new Error('Unable to load spectator powerup activity.');
}

/**
 * Build a typed realtime subscriber for spectator-chain events.
 */
export function createSpectatorChainRealtimeClient({
  subscribe
}: {
  subscribe: (listener: (event: SpectatorChainRealtimeEvent) => void) => () => void;
}) {
  return {
    subscribe(listener: (event: SpectatorChainRealtimeEvent) => void) {
      return subscribe(listener);
    }
  };
}
