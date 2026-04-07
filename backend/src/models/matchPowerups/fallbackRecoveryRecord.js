/* Purpose: Normalize UC-15 fallback recovery records when malformed feedback payloads require authoritative correction. */

const VALID_FAILURE_REASONS = new Set(['malformed_payload', 'incomplete_payload']);
const VALID_REFRESH_STATUSES = new Set(['pending', 'requested', 'reconciled']);

/**
 * Create one fallback recovery record.
 * @param {{
 *   correctedSummaryMessage?: string | null,
 *   failureReason: 'malformed_payload' | 'incomplete_payload',
 *   fallbackNoticeText: string,
 *   fallbackRecoveryId: string,
 *   feedbackOutcomeId: string,
 *   recipientParticipantId: string,
 *   recoveredAt?: string | null,
 *   reconciledStateVersion?: number | null,
 *   refreshStatus: 'pending' | 'requested' | 'reconciled',
 *   stalePresentationCleared: boolean
 * }} input
 */
export function createFallbackRecoveryRecord(input) {
  if (!VALID_FAILURE_REASONS.has(input.failureReason)) {
    throw new TypeError('failureReason must be malformed_payload or incomplete_payload.');
  }

  if (!VALID_REFRESH_STATUSES.has(input.refreshStatus)) {
    throw new TypeError('refreshStatus must be pending, requested, or reconciled.');
  }

  if (input.refreshStatus === 'reconciled') {
    if (input.stalePresentationCleared !== true) {
      throw new TypeError('stalePresentationCleared must be true when refreshStatus is reconciled.');
    }

    if (
      !Number.isInteger(input.reconciledStateVersion) ||
      Number(input.reconciledStateVersion) < 0
    ) {
      throw new TypeError('reconciledStateVersion must be set when refreshStatus is reconciled.');
    }
  }

  return {
    correctedSummaryMessage: input.correctedSummaryMessage ?? null,
    failureReason: input.failureReason,
    fallbackNoticeText: input.fallbackNoticeText,
    fallbackRecoveryId: input.fallbackRecoveryId,
    feedbackOutcomeId: input.feedbackOutcomeId,
    recipientParticipantId: input.recipientParticipantId,
    recoveredAt: input.recoveredAt ?? null,
    reconciledStateVersion: input.reconciledStateVersion ?? null,
    refreshStatus: input.refreshStatus,
    stalePresentationCleared: input.stalePresentationCleared === true
  };
}
