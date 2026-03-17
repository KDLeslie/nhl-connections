/* Purpose: Represent the authoritative UC-05 match session returned after a successful join. */

/**
 * Create a match-session record.
 * @param {{
 *   matchId: string,
 *   playerSlot: ReturnType<import('./PlayerSlot.js').createPlayerSlot>,
 *   sessionStateSnapshot: ReturnType<import('./SessionStateSnapshot.js').createSessionStateSnapshot>,
 *   status: 'forming' | 'active' | 'paused'
 * }} options
 */
export function createMatchSession({
  matchId,
  playerSlot,
  sessionStateSnapshot,
  status
}) {
  return {
    matchId,
    playerSlot: structuredClone(playerSlot),
    sessionStateSnapshot: structuredClone(sessionStateSnapshot),
    status
  };
}
