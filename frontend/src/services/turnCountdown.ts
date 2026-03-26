/* Purpose: Derive a locally ticking countdown from authoritative remaining time and the client receipt timestamp. */

/**
 * Calculate the current visible remaining time from the last authoritative snapshot.
 */
export function deriveDisplayedRemainingMs({
  authoritativeRemainingMs,
  now = Date.now(),
  snapshotReceivedAtMs
}: {
  authoritativeRemainingMs: number;
  now?: number;
  snapshotReceivedAtMs: number;
}) {
  const baselineRemainingMs = Math.max(0, authoritativeRemainingMs);
  return Math.max(0, baselineRemainingMs - Math.max(0, now - snapshotReceivedAtMs));
}
