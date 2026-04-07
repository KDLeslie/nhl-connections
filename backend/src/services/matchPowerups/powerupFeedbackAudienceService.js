/* Purpose: Resolve UC-15 explicit-feedback and state-only recipient scopes from authoritative participant impact data. */

/**
 * Create the participant-audience resolver for powerup feedback outcomes.
 */
export function createPowerupFeedbackAudienceService() {
  return {
    /**
     * Resolve recipient groups for one authoritative powerup outcome.
     * @param {{
     *   directlyAffectedParticipantIds?: string[],
     *   initiatingParticipantId: string,
     *   participants: string[]
     * }} input
     */
    resolveAudience({
      directlyAffectedParticipantIds = [],
      initiatingParticipantId,
      participants
    }) {
      const participantSet = new Set(participants);
      const directlyAffected = [...new Set(directlyAffectedParticipantIds)].filter(
        (participantId) =>
          participantId !== initiatingParticipantId &&
          participantSet.has(participantId)
      );
      const explicitRecipientIds = [initiatingParticipantId, ...directlyAffected].filter((participantId) =>
        participantSet.has(participantId)
      );
      const explicitRecipientSet = new Set(explicitRecipientIds);
      const stateOnlyRecipientIds = [...participantSet].filter(
        (participantId) => !explicitRecipientSet.has(participantId)
      );

      return {
        directlyAffectedParticipantIds: directlyAffected,
        explicitRecipientIds,
        stateOnlyRecipientIds
      };
    }
  };
}
