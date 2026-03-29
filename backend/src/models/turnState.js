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
 *   turnDurationSeconds?: number,
 *   turnId: string
 * }} input
 */
export function createTurnState(input) {
  const turnDurationSeconds = Number(input.turnDurationSeconds);

  return {
    activePlayerAvatar: input.activePlayerAvatar ?? null,
    activePlayerId: input.activePlayerId,
    activePlayerName: input.activePlayerName,
    expiresAt: input.expiresAt,
    matchId: input.matchId,
    remainingMs: Math.max(0, Number(input.remainingMs) || 0),
    serverTimestamp: input.serverTimestamp,
    turnDurationSeconds:
      Number.isInteger(turnDurationSeconds) && turnDurationSeconds > 0
        ? turnDurationSeconds
        : undefined,
    turnId: input.turnId
  };
}
