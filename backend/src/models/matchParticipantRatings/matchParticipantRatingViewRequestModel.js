/* Purpose: Normalize one UC-027 participant-rating request so services can persist stable request context. */
import { randomUUID } from 'node:crypto';

export const MATCH_PARTICIPANT_RATING_PHASES = Object.freeze(['in_match', 'pre_match']);
export const MATCH_PARTICIPANT_RATING_REQUEST_OUTCOMES = Object.freeze([
  'forbidden',
  'partial_success',
  'success',
  'temporary_unavailable'
]);
export const MATCH_PARTICIPANT_RATING_REQUEST_SOURCES = Object.freeze([
  'auto_retry',
  'manual_retry',
  'panel_open',
  'panel_refresh',
  'reconnect_reload',
  'roster_open'
]);
export const MATCH_PARTICIPANT_RATING_REQUEST_ROLES = Object.freeze([
  'guest_user',
  'registered_user'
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
 * Build one normalized participant-rating request.
 * @param {{
 *   matchId: string,
 *   matchMode: 'ranked' | 'non_ranked',
 *   matchPhase: 'in_match' | 'pre_match',
 *   privacyRestricted: boolean,
 *   requestId?: string,
 *   requestingParticipantId: string,
 *   requestingRole: 'guest_user' | 'registered_user',
 *   requestOutcome: 'forbidden' | 'partial_success' | 'success' | 'temporary_unavailable',
 *   requestSource: 'auto_retry' | 'manual_retry' | 'panel_open' | 'panel_refresh' | 'reconnect_reload' | 'roster_open',
 *   requestedAt: string
 * }} input
 */
export function createMatchParticipantRatingViewRequest(input) {
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.requestingParticipantId, 'requestingParticipantId');
  assertNonEmptyString(input.requestedAt, 'requestedAt');
  assertEnum(input.matchMode, 'matchMode', ['ranked', 'non_ranked']);
  assertEnum(input.matchPhase, 'matchPhase', MATCH_PARTICIPANT_RATING_PHASES);
  assertEnum(input.requestingRole, 'requestingRole', MATCH_PARTICIPANT_RATING_REQUEST_ROLES);
  assertEnum(input.requestOutcome, 'requestOutcome', MATCH_PARTICIPANT_RATING_REQUEST_OUTCOMES);
  assertEnum(input.requestSource, 'requestSource', MATCH_PARTICIPANT_RATING_REQUEST_SOURCES);

  return {
    matchId: input.matchId.trim(),
    matchMode: input.matchMode,
    matchPhase: input.matchPhase,
    privacyRestricted: Boolean(input.privacyRestricted),
    requestId: input.requestId ?? randomUUID(),
    requestingParticipantId: input.requestingParticipantId.trim(),
    requestingRole: input.requestingRole,
    requestOutcome: input.requestOutcome,
    requestSource: input.requestSource,
    requestedAt: input.requestedAt
  };
}
