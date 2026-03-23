/* Purpose: Provide typed realtime chain update subscriptions for chain-history UI syncing. */

import {
  normalizeChainSnapshot,
  type ChainStateSnapshot
} from './chainViewState';

export interface ChainUpdatedEvent {
  eventType: 'chain.updated';
  payload: ChainStateSnapshot;
}

export interface ChainResyncRequiredEvent {
  eventType: 'chain.resync_required';
  payload: {
    matchId: string;
    reason: 'mismatch' | 'out_of_order' | 'stale';
  };
}

export interface ChainResyncFailedEvent {
  eventType: 'chain.resync_failed';
  payload: {
    error: string;
    matchId: string;
  };
}

export type ChainRealtimeEvent =
  | ChainResyncFailedEvent
  | ChainResyncRequiredEvent
  | ChainUpdatedEvent;

function normalizeReason(reason: unknown): 'mismatch' | 'out_of_order' | 'stale' {
  if (reason === 'out_of_order' || reason === 'stale') {
    return reason;
  }

  return 'mismatch';
}

function normalizeEvent(event: ChainRealtimeEvent): ChainRealtimeEvent {
  if (event.eventType === 'chain.updated') {
    return {
      eventType: 'chain.updated',
      payload: normalizeChainSnapshot(event.payload)
    };
  }

  if (event.eventType === 'chain.resync_required') {
    return {
      eventType: 'chain.resync_required',
      payload: {
        matchId: event.payload.matchId,
        reason: normalizeReason(event.payload.reason)
      }
    };
  }

  return {
    eventType: 'chain.resync_failed',
    payload: {
      error: event.payload.error,
      matchId: event.payload.matchId
    }
  };
}

/**
 * Create an in-memory typed chain realtime client for UI synchronization.
 */
export function createChainRealtimeClient() {
  const listeners = new Set<(event: ChainRealtimeEvent) => void>();

  return {
    publish(event: ChainRealtimeEvent) {
      const normalized = normalizeEvent(event);
      for (const listener of listeners) {
        listener(normalized);
      }
    },
    subscribe(listener: (event: ChainRealtimeEvent) => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
