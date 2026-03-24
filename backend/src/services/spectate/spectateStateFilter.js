/* Purpose: Strip UC-20 spectator-visible match state down to read-only, non-sensitive fields. */

/**
 * Create the spectator-safe state filter.
 */
export function createSpectateStateFilter() {
  return {
    filterMatchState(match) {
      if (!match) {
        return null;
      }

      return {
        activeTurnParticipantId: match.activeTurnParticipantId,
        chainPlayerIds: [...(match.chainPlayerIds ?? [])],
        currentPlayerId: match.currentPlayerId,
        matchId: match.matchId,
        participants: (match.participants ?? []).map((participant) => ({
          participantId: participant.participantId,
          role: participant.role
        })),
        status: match.status,
        turnId: match.turnId,
        turnSequence: match.turnSequence
      };
    }
  };
}
