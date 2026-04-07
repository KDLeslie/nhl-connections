/* Purpose: Define retained UC-13 latest-snapshot metadata for reconnect and resync-only restoration. */

/**
 * Create one retained powerup synchronization snapshot record.
 * @param {{
 *   expiresAt: string | null,
 *   matchId: string,
 *   retainedAt: string,
 *   retainedForParticipantIds: string[],
 *   snapshotAvailable: boolean,
 *   stateVersion: number
 * }} input
 */
export function createPowerupSyncRetention(input) {
  if (!Number.isInteger(input.stateVersion) || input.stateVersion < 0) {
    throw new TypeError('stateVersion must be a non-negative integer.');
  }

  return {
    expiresAt: input.expiresAt,
    matchId: input.matchId,
    retainedAt: input.retainedAt,
    retainedForParticipantIds: [...input.retainedForParticipantIds],
    snapshotAvailable: input.snapshotAvailable === true,
    stateVersion: input.stateVersion
  };
}
