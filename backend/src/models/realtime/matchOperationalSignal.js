/* Purpose: Normalize UC-40 operational-signal records for outage, ordering, and resync review. */

export const MATCH_OPERATIONAL_SIGNAL_TYPE = Object.freeze({
  ORDERING_ANOMALY: 'ordering_anomaly',
  OUTAGE_ACTION_REJECTION: 'outage_action_rejection',
  RESYNC_DELAY: 'resync_delay'
});

/**
 * Create one operational signal record.
 * @param {{
 *   details?: Record<string, unknown>,
 *   matchId: string,
 *   participantId?: string | null,
 *   recordedAt: string,
 *   signalId: string,
 *   signalType: string,
 *   value: number | string
 * }} input
 */
export function createMatchOperationalSignal(input) {
  return {
    details: structuredClone(input.details ?? {}),
    matchId: input.matchId,
    participantId: input.participantId ?? null,
    recordedAt: input.recordedAt,
    signalId: input.signalId,
    signalType: input.signalType,
    value: input.value
  };
}
