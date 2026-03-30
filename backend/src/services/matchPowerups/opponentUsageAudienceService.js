/* Purpose: Resolve UC-16 live-notice audiences so every connected non-activating participant receives opponent usage visibility. */

/**
 * Create the UC-16 audience resolver for opponent usage notices.
 */
export function createOpponentUsageAudienceService() {
  return {
    /**
     * Resolve all non-activating match participants.
     * @param {{
     *   initiatingParticipantId: string,
     *   participants: string[]
     * }} input
     */
    resolveLiveRecipients({
      initiatingParticipantId,
      participants
    }) {
      const participantSet = new Set(participants);
      return [...participantSet].filter((participantId) => participantId !== initiatingParticipantId);
    }
  };
}
