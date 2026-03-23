/* Purpose: Normalize authoritative UC-08 turn snapshot payloads for API and realtime delivery. */

/**
 * Create one normalized turn-state snapshot.
 * @param {{
 *   activePlayerAvatar?: string | null,
 *   activePlayerId: string,
 *   activePlayerName: string,
 *   expiresAt: string,
 *   matchId: string,
 *   remainingMs: number,
 *   serverTimestamp: string,
 *   turnId: string
 * }} input
 */
export function createTurnState(input) {
  return {
    activePlayerAvatar: input.activePlayerAvatar ?? null,
    activePlayerId: input.activePlayerId,
    activePlayerName: input.activePlayerName,
    expiresAt: input.expiresAt,
    matchId: input.matchId,
    remainingMs: Math.max(0, Number(input.remainingMs) || 0),
    serverTimestamp: input.serverTimestamp,
    turnId: input.turnId
  };
}
