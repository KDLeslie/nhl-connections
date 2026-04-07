/* Purpose: Open a match-scoped WebSocket stream for UC-13/UC-15/UC-16 realtime powerup events. */
import type { MatchSessionContext } from './connectionValidationApi';
import type { MatchPowerupRealtimeEvent } from './matchPowerupTypes';
import type { MatchPowerupFeedbackRealtimeEvent } from './matchPowerupFeedbackTypes';
import type { OpponentPowerupUsageRealtimeEvent } from './opponentPowerupUsageTypes';
import { connectSharedMatchRealtimeSocket } from './sharedMatchRealtimeSocket';

export type MatchPowerupRealtimeEventEnvelope =
  | MatchPowerupRealtimeEvent
  | MatchPowerupFeedbackRealtimeEvent
  | OpponentPowerupUsageRealtimeEvent;

const MATCH_POWERUP_EVENT_TYPES = new Set([
  'opponent_powerup_usage',
  'powerup_activation_rejected',
  'powerup_consumed',
  'powerup_consumption_rolled_back',
  'powerup_feedback',
  'powerup_state_applied'
]);

function isMatchPowerupRealtimeEventEnvelope(input: unknown): input is MatchPowerupRealtimeEventEnvelope {
  if (!input || typeof input !== 'object') {
    return false;
  }

  const candidate = input as {
    eventType?: unknown;
    payload?: unknown;
  };

  if (typeof candidate.eventType !== 'string' || !MATCH_POWERUP_EVENT_TYPES.has(candidate.eventType)) {
    return false;
  }

  if (!candidate.payload || typeof candidate.payload !== 'object') {
    return false;
  }

  const payload = candidate.payload as {
    matchId?: unknown;
  };

  return typeof payload.matchId === 'string' && payload.matchId.length > 0;
}

export interface MatchPowerupRealtimeClient {
  close: () => void;
}

/**
 * Connect one logical subscriber and emit only UC-13/UC-15/UC-16 powerup realtime events.
 */
export function connectMatchPowerupRealtimeClient({
  matchId,
  onClose,
  onError,
  onEvent,
  onOpen,
  sessionContext,
  webSocketFactory = (url: string) => new WebSocket(url)
}: {
  matchId: string;
  onClose?: () => void;
  onError?: () => void;
  onEvent: (event: MatchPowerupRealtimeEventEnvelope) => void;
  onOpen?: () => void;
  sessionContext: MatchSessionContext;
  webSocketFactory?: (url: string) => WebSocket;
}): MatchPowerupRealtimeClient {
  const sharedConnection = connectSharedMatchRealtimeSocket({
    matchId,
    onClose,
    onError,
    onMessage(message) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(message);
      } catch {
        return;
      }

      if (!isMatchPowerupRealtimeEventEnvelope(parsed)) {
        return;
      }

      onEvent(parsed);
    },
    onOpen,
    sessionContext,
    webSocketFactory
  });

  return {
    close() {
      sharedConnection.close();
    }
  };
}
