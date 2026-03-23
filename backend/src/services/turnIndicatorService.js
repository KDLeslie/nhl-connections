/* Purpose: Build UC-08 presentation-friendly turn-indicator state from snapshot and participant presence data. */

/**
 * Create the turn-indicator projection service.
 */
export function createTurnIndicatorService() {
  return {
    deriveIndicatorState({ participantPresence = [], turnSnapshot }) {
      const activePresence = participantPresence.find(
        (presence) => presence.participantId === turnSnapshot.currentParticipantId
      );

      return {
        activePlayerId: turnSnapshot.activePlayerId,
        activePlayerName: turnSnapshot.activePlayerName,
        connectionStatus: activePresence?.connectionStatus ?? 'connected',
        isPaused: turnSnapshot.isPaused === true,
        remainingMs: turnSnapshot.remainingMs,
        resyncState: turnSnapshot.resyncState ?? 'idle',
        statusMessage: turnSnapshot.statusMessage ?? null,
        turnId: turnSnapshot.turnId
      };
    }
  };
}
