/* Purpose: Normalize disconnect-time timer outcomes so timer expiry remains authoritative in UC-42. */

/**
 * Create one turn outcome decision.
 * @param {{
 *   decisionId?: string,
 *   matchId: string,
 *   outcome?: 'turn_completed' | 'turn_lost_on_timeout',
 *   playerId: string,
 *   timerExpiredAt: string,
 *   turnIndex: number,
 *   wasConnectedAtExpiry: boolean
 * }} input
 */
export function createTurnOutcomeDecision({
  decisionId = `decision-${Math.random().toString(16).slice(2)}`,
  matchId,
  outcome = 'turn_completed',
  playerId,
  timerExpiredAt,
  turnIndex,
  wasConnectedAtExpiry
}) {
  if (!wasConnectedAtExpiry && outcome !== 'turn_lost_on_timeout') {
    throw new Error('Disconnected participants must lose the turn on timeout.');
  }

  return {
    decisionId,
    matchId,
    outcome,
    playerId,
    timerExpiredAt,
    turnIndex,
    wasConnectedAtExpiry
  };
}
