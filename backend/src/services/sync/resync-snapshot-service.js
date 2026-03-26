/* Purpose: Produce UC-42 resync snapshots that return the latest authoritative turn/timer state after reconnect. */
import {
  SYNC_EVENT_TYPES,
  createSynchronizationUpdateEvent
} from '../../models/sync/synchronization-update-event.js';

/**
 * Create one resync snapshot service.
 * @param {{
 *   clock?: { now: () => Date }
 * }} options
 */
export function createResyncSnapshotService({
  clock = {
    now: () => new Date()
  }
} = {}) {
  return {
    createSnapshot(state) {
      const publishedAt = clock.now().toISOString();
      return createSynchronizationUpdateEvent({
        eventType: SYNC_EVENT_TYPES.RESYNC_SNAPSHOT,
        fromVersion: state.stateVersion,
        matchId: state.matchId,
        payload: {
          eventType: SYNC_EVENT_TYPES.RESYNC_SNAPSHOT,
          matchId: state.matchId,
          publishedAt,
          stateVersion: state.stateVersion,
          timerRemainingMs: state.timerRemainingMs,
          turnOwnerId: state.currentTurnOwnerId
        },
        publishedAt,
        timerRemainingMs: state.timerRemainingMs,
        toVersion: state.stateVersion,
        turnOwnerId: state.currentTurnOwnerId
      });
    }
  };
}
