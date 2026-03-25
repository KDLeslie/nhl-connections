/* Purpose: Provide typed realtime timeout event subscriptions for UC-10 result and timer-resync synchronization. */
import type {
  TimeoutResyncSnapshot,
  TimeoutResultViewState
} from './timeoutViewState';

export type TimeoutRealtimeEvent =
  | {
      eventType: 'timeout.resolved';
      payload: TimeoutResultViewState;
    }
  | {
      eventType: 'timer.resync';
      payload: Omit<TimeoutResyncSnapshot, 'remainingMs' | 'serverTimestamp' | 'timeoutResult'>;
    };

function normalizeOutcome(outcome: unknown): 'eliminated' | 'match_ended' {
  return outcome === 'match_ended' ? 'match_ended' : 'eliminated';
}

function normalizeTimeoutResolvedPayload(payload: TimeoutResultViewState): TimeoutResultViewState {
  return {
    matchId: payload.matchId,
    outcome: normalizeOutcome(payload.outcome),
    participantId: payload.participantId,
    reason: 'timeout',
    resolvedAt: payload.resolvedAt,
    winnerParticipantId: payload.winnerParticipantId
  };
}

/**
 * Create an in-memory realtime timeout client for UI-level subscription tests and integration wiring.
 */
export function createTimeoutRealtimeClient() {
  const listeners = new Set<(event: TimeoutRealtimeEvent) => void>();

  return {
    publish(event: TimeoutRealtimeEvent) {
      const normalized =
        event.eventType === 'timeout.resolved'
          ? {
              eventType: 'timeout.resolved' as const,
              payload: normalizeTimeoutResolvedPayload(event.payload)
            }
          : {
              eventType: 'timer.resync' as const,
              payload: {
                activeParticipantId: event.payload.activeParticipantId,
                expiresAt: event.payload.expiresAt,
                matchId: event.payload.matchId,
                turnId: event.payload.turnId,
                version: event.payload.version
              }
            };

      for (const listener of listeners) {
        listener(normalized);
      }
    },
    subscribe(listener: (event: TimeoutRealtimeEvent) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
