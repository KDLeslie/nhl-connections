/* Purpose: Compute UC-06 disconnect-aware next-turn participant selection. */

/**
 * Create turn-advance policy service.
 */
export function createTurnAdvanceService() {
  return {
    determineAdvance({ currentParticipantId, participants }) {
      if (!Array.isArray(participants) || participants.length === 0) {
        return {
          nextParticipantId: null,
          paused: true,
          skippedParticipantIds: []
        };
      }

      const currentIndex = participants.findIndex(
        (participant) => participant.participantId === currentParticipantId
      );
      const startIndex = currentIndex === -1 ? 0 : currentIndex;
      const skippedParticipantIds = [];

      for (let offset = 1; offset <= participants.length; offset += 1) {
        const index = (startIndex + offset) % participants.length;
        const participant = participants[index];
        const isConnected = participant.isConnected !== false;
        const isEligibleRole = participant.role !== 'spectator';

        if (isConnected && isEligibleRole) {
          return {
            nextParticipantId: participant.participantId,
            paused: false,
            skippedParticipantIds
          };
        }

        skippedParticipantIds.push(participant.participantId);
      }

      return {
        nextParticipantId: null,
        paused: true,
        skippedParticipantIds
      };
    }
  };
}
