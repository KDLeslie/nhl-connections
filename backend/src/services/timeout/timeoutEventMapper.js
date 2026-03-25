/* Purpose: Map timeout domain models into realtime-safe payloads for UC-10 broadcast contracts. */

/**
 * Create a timeout-event mapper.
 */
export function createTimeoutEventMapper() {
  return {
    mapResolvedEvent(timeoutResult) {
      return {
        matchId: timeoutResult.matchId,
        outcome: timeoutResult.outcome,
        participantId: timeoutResult.participantId,
        reason: timeoutResult.reason,
        resolvedAt: timeoutResult.resolvedAt,
        winnerParticipantId: timeoutResult.winnerParticipantId
      };
    },
    mapTimerResyncEvent({ activeParticipantId, expiresAt, matchId, turnId, version }) {
      return {
        activeParticipantId,
        expiresAt,
        matchId,
        turnId,
        version
      };
    }
  };
}
