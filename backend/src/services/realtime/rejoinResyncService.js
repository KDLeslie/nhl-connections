/* Purpose: Return current authoritative state for first-time join and reconnect/resync flows in UC-40. */
import { RESYNC_STATE, createResyncStatus } from '../../models/resyncStatus.js';

/**
 * Create the realtime join/resync response mapper.
 */
export function createRejoinResyncService() {
  return {
    createResponse({ match, participantConnectionState }) {
      return {
        authoritativeState: structuredClone(match.state),
        batchWindowMs: 100,
        matchId: match.matchId,
        participantConnectionState: structuredClone(participantConnectionState),
        resyncPolicy: {
          maxAttempts: 5,
          retryIntervalsSeconds: [1, 2, 4, 8, 15],
          terminalState: 'unsynchronized',
          totalWindowSeconds: 30
        },
        resyncStatus: createResyncStatus({
          lastSnapshotAt: match.state.updatedAt ?? match.createdAt,
          resyncState: RESYNC_STATE.IDLE
        }),
        stateVersion: match.state.stateVersion
      };
    }
  };
}
