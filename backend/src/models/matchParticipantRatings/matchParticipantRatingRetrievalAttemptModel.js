/* Purpose: Normalize UC-027 retrieval-attempt records so retry timing stays consistent across outcomes. */
import { randomUUID } from 'node:crypto';

export const MATCH_PARTICIPANT_RATING_ATTEMPT_STATUSES = Object.freeze([
  'failed_temporary',
  'in_progress',
  'partially_succeeded',
  'succeeded'
]);
export const MATCH_PARTICIPANT_RATING_ATTEMPT_TYPES = Object.freeze([
  'auto_retry',
  'initial',
  'manual_retry',
  'reconnect_reload'
]);

function assertEnum(value, fieldName, allowedValues) {
  if (!allowedValues.includes(value)) {
    throw new TypeError(`${fieldName} must be one of ${allowedValues.join(', ')}.`);
  }
}

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Build one normalized retrieval-attempt record.
 * @param {{
 *   attemptId?: string,
 *   attemptStatus: 'failed_temporary' | 'in_progress' | 'partially_succeeded' | 'succeeded',
 *   attemptType: 'auto_retry' | 'initial' | 'manual_retry' | 'reconnect_reload',
 *   nextRetryDueAt?: string | null,
 *   requestId: string,
 *   resolvedAt?: string | null,
 *   retrySequenceNumber?: number | null,
 *   retryable: boolean,
 *   startedAt: string
 * }} input
 */
export function createMatchParticipantRatingRetrievalAttempt(input) {
  assertEnum(input.attemptStatus, 'attemptStatus', MATCH_PARTICIPANT_RATING_ATTEMPT_STATUSES);
  assertEnum(input.attemptType, 'attemptType', MATCH_PARTICIPANT_RATING_ATTEMPT_TYPES);
  assertNonEmptyString(input.requestId, 'requestId');
  assertNonEmptyString(input.startedAt, 'startedAt');

  return {
    attemptId: input.attemptId ?? randomUUID(),
    attemptStatus: input.attemptStatus,
    attemptType: input.attemptType,
    nextRetryDueAt: input.nextRetryDueAt ?? null,
    requestId: input.requestId.trim(),
    resolvedAt: input.resolvedAt ?? null,
    retrySequenceNumber:
      typeof input.retrySequenceNumber === 'number' ? input.retrySequenceNumber : null,
    retryable: Boolean(input.retryable),
    startedAt: input.startedAt
  };
}
