/* Purpose: Build and validate UC-05 synchronized state snapshots delivered at match placement time. */

/**
 * Create one session-state snapshot payload.
 * @param {{
 *   chainProgress?: Array<Record<string, unknown>>,
 *   matchId: string,
 *   matchStatus: string,
 *   participantIds: string[],
 *   ruleset: Record<string, unknown>,
 *   serverTimestamp: string,
 *   timerSettings: Record<string, unknown>
 * }} options
 */
export function createSessionStateSnapshot({
  chainProgress = [],
  matchId,
  matchStatus,
  participantIds,
  ruleset,
  serverTimestamp,
  timerSettings
}) {
  return {
    chainProgress: structuredClone(chainProgress),
    matchId,
    matchStatus,
    participantIds: [...participantIds],
    ruleset: structuredClone(ruleset),
    serverTimestamp,
    timerSettings: structuredClone(timerSettings)
  };
}

/**
 * Return true when a snapshot is older than the accepted staleness threshold.
 * @param {{
 *   serverTimestamp: string
 * }} snapshot
 * @param {{
 *   now: Date,
 *   staleAfterMilliseconds: number
 * }} options
 */
export function isSnapshotStale(snapshot, { now, staleAfterMilliseconds }) {
  return now.getTime() - new Date(snapshot.serverTimestamp).getTime() > staleAfterMilliseconds;
}
