/* Purpose: Normalize panel-level availability and retry controls for UC-027 roster and participant-panel UIs. */
import { randomUUID } from 'node:crypto';

export const MATCH_PARTICIPANT_RATING_NOTICE_KEYS = Object.freeze([
  'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE',
  'NONE'
]);
export const MATCH_PARTICIPANT_RATING_PANEL_AVAILABILITY = Object.freeze([
  'loaded',
  'loading',
  'partial_success',
  'temporarily_unavailable'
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
 * Build one normalized panel-state snapshot.
 * @param {{
 *   autoRetryScheduled?: boolean,
 *   lastUpdatedAt: string,
 *   loadingVisible?: boolean,
 *   manualRetryAvailable?: boolean,
 *   noticeTextKey?: 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE' | 'NONE',
 *   panelAvailability: 'loaded' | 'loading' | 'partial_success' | 'temporarily_unavailable',
 *   panelStateId?: string,
 *   participantIds?: string[],
 *   requestId: string,
 *   retryControlsOperable?: boolean,
 *   temporaryNoticeVisible?: boolean
 * }} input
 */
export function createMatchParticipantRatingPanelState(input) {
  assertNonEmptyString(input.requestId, 'requestId');
  assertNonEmptyString(input.lastUpdatedAt, 'lastUpdatedAt');
  assertEnum(
    input.panelAvailability,
    'panelAvailability',
    MATCH_PARTICIPANT_RATING_PANEL_AVAILABILITY
  );

  const noticeTextKey =
    input.noticeTextKey ??
    (input.panelAvailability === 'partial_success' ||
    input.panelAvailability === 'temporarily_unavailable'
      ? 'MATCH_PARTICIPANT_RATINGS_TEMPORARILY_UNAVAILABLE'
      : 'NONE');

  assertEnum(noticeTextKey, 'noticeTextKey', MATCH_PARTICIPANT_RATING_NOTICE_KEYS);

  return {
    autoRetryScheduled: Boolean(input.autoRetryScheduled),
    lastUpdatedAt: input.lastUpdatedAt,
    loadingVisible:
      typeof input.loadingVisible === 'boolean'
        ? input.loadingVisible
        : input.panelAvailability === 'loading',
    manualRetryAvailable: Boolean(input.manualRetryAvailable),
    noticeTextKey,
    panelAvailability: input.panelAvailability,
    panelStateId: input.panelStateId ?? randomUUID(),
    participantIds: Array.isArray(input.participantIds) ? [...input.participantIds] : [],
    requestId: input.requestId.trim(),
    retryControlsOperable:
      typeof input.retryControlsOperable === 'boolean'
        ? input.retryControlsOperable
        : Boolean(input.manualRetryAvailable),
    temporaryNoticeVisible:
      typeof input.temporaryNoticeVisible === 'boolean'
        ? input.temporaryNoticeVisible
        : input.panelAvailability === 'partial_success' ||
          input.panelAvailability === 'temporarily_unavailable'
  };
}
