/* Purpose: Retain and serve latest-snapshot-only UC-13 powerup synchronization state for reconnecting participants. */
import { createPowerupSyncRetention } from '../../models/matchPowerups/powerupSyncRetention.js';

/**
 * Create snapshot-retention orchestration for UC-13 reconnect flows.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createMatchPowerupResyncService({ clock }) {
  const retainedSnapshotsByMatch = new Map();

  return {
    clearMatch({ matchId }) {
      retainedSnapshotsByMatch.delete(matchId);
    },
    getLatestSnapshot({ matchId }) {
      const record = retainedSnapshotsByMatch.get(matchId);
      if (!record) {
        return null;
      }

      return {
        retention: structuredClone(record.retention),
        snapshot: structuredClone(record.snapshot)
      };
    },
    retainLatestSnapshot({
      matchId,
      retainedForParticipantIds,
      state,
      stateVersion
    }) {
      const retainedAt = clock.now().toISOString();
      const retention = createPowerupSyncRetention({
        expiresAt: null,
        matchId,
        retainedAt,
        retainedForParticipantIds,
        snapshotAvailable: true,
        stateVersion
      });

      const snapshot = {
        matchId,
        state: structuredClone(state),
        stateVersion
      };

      retainedSnapshotsByMatch.set(matchId, {
        retention,
        snapshot
      });

      return {
        retention: structuredClone(retention),
        snapshot: structuredClone(snapshot)
      };
    }
  };
}
