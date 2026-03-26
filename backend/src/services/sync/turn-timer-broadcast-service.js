/* Purpose: Publish UC-42 authoritative turn and timer events to match-scoped listeners with monotonic versions. */
import {
  SYNC_EVENT_TYPES,
  createSynchronizationUpdateEvent
} from '../../models/sync/synchronization-update-event.js';
import { createVersionOrderingService } from './version-ordering-service.js';

/**
 * Create one in-memory turn/timer broadcast service.
 * @param {{
 *   clock?: { now: () => Date },
 *   versionOrderingService?: ReturnType<import('./version-ordering-service.js').createVersionOrderingService>
 * }} options
 */
export function createTurnTimerBroadcastService({
  clock = {
    now: () => new Date()
  },
  versionOrderingService = createVersionOrderingService()
} = {}) {
  const listenersByMatchId = new Map();
  const eventsByMatchId = new Map();

  function publish(matchId, eventType, payload, versions) {
    const event = createSynchronizationUpdateEvent({
      eventType,
      fromVersion: versions.fromVersion,
      matchId,
      payload,
      publishedAt: payload.publishedAt,
      timerRemainingMs: payload.timerRemainingMs,
      toVersion: versions.toVersion,
      turnOwnerId: payload.turnOwnerId
    });
    const events = eventsByMatchId.get(matchId) ?? [];
    events.push(event);
    eventsByMatchId.set(matchId, events);

    for (const listener of listenersByMatchId.get(matchId) ?? []) {
      listener(structuredClone(event));
    }

    return structuredClone(event);
  }

  return {
    listPublishedEvents(matchId) {
      return (eventsByMatchId.get(matchId) ?? []).map((event) => structuredClone(event));
    },
    publishTimerUpdated(state) {
      versionOrderingService.assertNextVersion({
        currentVersion: state.stateVersion - 1,
        nextVersion: state.stateVersion
      });
      return publish(
        state.matchId,
        SYNC_EVENT_TYPES.TIMER_UPDATED,
        {
          eventType: SYNC_EVENT_TYPES.TIMER_UPDATED,
          fromVersion: state.stateVersion - 1,
          matchId: state.matchId,
          publishedAt: clock.now().toISOString(),
          timerRemainingMs: state.timerRemainingMs,
          toVersion: state.stateVersion,
          turnOwnerId: state.currentTurnOwnerId
        },
        {
          fromVersion: state.stateVersion - 1,
          toVersion: state.stateVersion
        }
      );
    },
    publishTurnChanged(previousState, nextState) {
      versionOrderingService.assertNextVersion({
        currentVersion: previousState.stateVersion,
        nextVersion: nextState.stateVersion
      });
      return publish(
        nextState.matchId,
        SYNC_EVENT_TYPES.TURN_CHANGED,
        {
          eventType: SYNC_EVENT_TYPES.TURN_CHANGED,
          fromVersion: previousState.stateVersion,
          matchId: nextState.matchId,
          publishedAt: clock.now().toISOString(),
          timerRemainingMs: nextState.timerRemainingMs,
          toVersion: nextState.stateVersion,
          turnOwnerId: nextState.currentTurnOwnerId
        },
        {
          fromVersion: previousState.stateVersion,
          toVersion: nextState.stateVersion
        }
      );
    },
    subscribe(matchId, listener) {
      const listeners = listenersByMatchId.get(matchId) ?? new Set();
      listeners.add(listener);
      listenersByMatchId.set(matchId, listeners);

      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          listenersByMatchId.delete(matchId);
        }
      };
    }
  };
}
