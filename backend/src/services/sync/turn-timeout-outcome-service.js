/* Purpose: Apply the UC-42 timer-precedence rule when disconnect-window and timer expiry overlap. */
import { createTurnOutcomeDecision } from '../../models/sync/turn-outcome-decision.js';

/**
 * Create one turn-timeout outcome service.
 */
export function createTurnTimeoutOutcomeService() {
  const decisions = [];

  return {
    listDecisions(matchId) {
      return decisions.filter((decision) => decision.matchId === matchId).map((decision) => structuredClone(decision));
    },
    resolveOutcome({ matchId, playerId, timerExpiredAt, turnIndex, wasConnectedAtExpiry }) {
      const decision = createTurnOutcomeDecision({
        matchId,
        outcome: wasConnectedAtExpiry ? 'turn_completed' : 'turn_lost_on_timeout',
        playerId,
        timerExpiredAt,
        turnIndex,
        wasConnectedAtExpiry
      });
      decisions.push(decision);
      return decision;
    }
  };
}
