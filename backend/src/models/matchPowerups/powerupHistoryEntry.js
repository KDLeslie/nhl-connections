/* Purpose: Normalize UC-15 in-match history entries so reconnect and live feedback preserve the same authoritative meaning. */

/**
 * Create one reviewable powerup history entry.
 * @param {{
 *   feedbackOutcomeId: string,
 *   historyEntryId: string,
 *   historySummary: string,
 *   initiatingParticipantId: string,
 *   initiatingParticipantDisplayName?: string,
 *   matchId: string,
 *   outcomeType: 'full_effect' | 'partial_effect' | 'fallback_recovered',
 *   powerupId: string,
 *   recordedAt: string
 * }} input
 */
export function createPowerupHistoryEntry(input) {
  return {
    feedbackOutcomeId: input.feedbackOutcomeId,
    historyEntryId: input.historyEntryId,
    historySummary: input.historySummary,
    initiatingParticipantId: input.initiatingParticipantId,
    ...(typeof input.initiatingParticipantDisplayName === 'string' &&
    input.initiatingParticipantDisplayName.trim().length > 0
      ? { initiatingParticipantDisplayName: input.initiatingParticipantDisplayName.trim() }
      : {}),
    matchId: input.matchId,
    outcomeType: input.outcomeType,
    powerupId: input.powerupId,
    recordedAt: input.recordedAt
  };
}
