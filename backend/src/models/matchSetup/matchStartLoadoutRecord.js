/* Purpose: Capture the authoritative UC-12 match-start loadout outcome for post-match review. */

export const MATCH_START_LOADOUT_STATUS = Object.freeze({
  LATEST_CONFIRMED: 'latest_confirmed',
  NO_LOADOUT: 'no_loadout',
  PRIOR_CONFIRMED_RETAINED: 'prior_confirmed_retained'
});

const ALLOWED_MATCH_START_STATUSES = new Set(Object.values(MATCH_START_LOADOUT_STATUS));

/**
 * Create one authoritative match-start loadout record.
 * @param {{
 *   appliedLoadoutId?: string | null,
 *   matchId: string,
 *   messageText: string,
 *   participantId: string,
 *   recordedAt: string,
 *   recordId: string,
 *   sourceSaveAttemptId?: string | null,
 *   startingLoadoutStatus: 'latest_confirmed' | 'prior_confirmed_retained' | 'no_loadout'
 * }} payload
 */
export function createMatchStartLoadoutRecord(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A match-start loadout payload is required.');
  }

  if (typeof payload.recordId !== 'string' || payload.recordId.trim().length === 0) {
    throw new Error('recordId is required.');
  }

  if (typeof payload.matchId !== 'string' || payload.matchId.trim().length === 0) {
    throw new Error('matchId is required.');
  }

  if (typeof payload.participantId !== 'string' || payload.participantId.trim().length === 0) {
    throw new Error('participantId is required.');
  }

  if (!ALLOWED_MATCH_START_STATUSES.has(payload.startingLoadoutStatus)) {
    throw new Error('startingLoadoutStatus is invalid.');
  }

  if (typeof payload.messageText !== 'string' || payload.messageText.trim().length === 0) {
    throw new Error('messageText is required.');
  }

  if (typeof payload.recordedAt !== 'string' || payload.recordedAt.trim().length === 0) {
    throw new Error('recordedAt is required.');
  }

  if (
    payload.startingLoadoutStatus === MATCH_START_LOADOUT_STATUS.NO_LOADOUT &&
    payload.appliedLoadoutId
  ) {
    throw new Error('no_loadout records must not include appliedLoadoutId.');
  }

  if (
    payload.startingLoadoutStatus !== MATCH_START_LOADOUT_STATUS.NO_LOADOUT &&
    (!payload.appliedLoadoutId || payload.appliedLoadoutId.trim().length === 0)
  ) {
    throw new Error('confirmed match-start records require appliedLoadoutId.');
  }

  return {
    appliedLoadoutId: payload.appliedLoadoutId ?? null,
    matchId: payload.matchId.trim(),
    messageText: payload.messageText.trim(),
    participantId: payload.participantId.trim(),
    recordedAt: payload.recordedAt,
    recordId: payload.recordId.trim(),
    sourceSaveAttemptId: payload.sourceSaveAttemptId ?? null,
    startingLoadoutStatus: payload.startingLoadoutStatus
  };
}
