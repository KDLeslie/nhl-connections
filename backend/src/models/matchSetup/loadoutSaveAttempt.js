/* Purpose: Define UC-12 save-attempt lifecycle records for automatic and manual retry outcomes. */

export const LOADOUT_SAVE_STATE = Object.freeze({
  AUTO_RETRYING: 'auto_retrying',
  CONFIRMED: 'confirmed',
  FAILED_WINDOW_LOCKED: 'failed_window_locked',
  INITIAL_ATTEMPT: 'initial_attempt',
  MANUAL_RETRY_REQUIRED: 'manual_retry_required'
});

const ALLOWED_SAVE_STATES = new Set(Object.values(LOADOUT_SAVE_STATE));

/**
 * Create one loadout-save attempt record.
 * @param {{
 *   automaticRetryCount?: number,
 *   candidateLoadoutId: string,
 *   firstAttemptAt: string,
 *   matchId: string,
 *   participantId: string,
 *   playerMessage: string,
 *   priorConfirmedLoadoutId?: string | null,
 *   resolvedAt?: string | null,
 *   resultingConfirmedLoadoutId?: string | null,
 *   retrySourceAttemptId?: string | null,
 *   saveAttemptId: string,
 *   saveState?: 'initial_attempt' | 'auto_retrying' | 'confirmed' | 'manual_retry_required' | 'failed_window_locked'
 * }} payload
 */
export function createLoadoutSaveAttempt(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A save-attempt payload is required.');
  }

  if (typeof payload.saveAttemptId !== 'string' || payload.saveAttemptId.trim().length === 0) {
    throw new Error('saveAttemptId is required.');
  }

  if (typeof payload.matchId !== 'string' || payload.matchId.trim().length === 0) {
    throw new Error('matchId is required.');
  }

  if (typeof payload.participantId !== 'string' || payload.participantId.trim().length === 0) {
    throw new Error('participantId is required.');
  }

  if (typeof payload.candidateLoadoutId !== 'string' || payload.candidateLoadoutId.trim().length === 0) {
    throw new Error('candidateLoadoutId is required.');
  }

  const automaticRetryCount = payload.automaticRetryCount ?? 0;
  if (!Number.isInteger(automaticRetryCount) || automaticRetryCount < 0 || automaticRetryCount > 1) {
    throw new Error('automaticRetryCount must be 0 or 1.');
  }

  const saveState = payload.saveState ?? LOADOUT_SAVE_STATE.INITIAL_ATTEMPT;
  if (!ALLOWED_SAVE_STATES.has(saveState)) {
    throw new Error('saveState is invalid.');
  }

  if (typeof payload.playerMessage !== 'string' || payload.playerMessage.trim().length === 0) {
    throw new Error('playerMessage is required.');
  }

  if (typeof payload.firstAttemptAt !== 'string' || payload.firstAttemptAt.trim().length === 0) {
    throw new Error('firstAttemptAt is required.');
  }

  if (saveState === LOADOUT_SAVE_STATE.CONFIRMED && !payload.resultingConfirmedLoadoutId) {
    throw new Error('confirmed save attempts require resultingConfirmedLoadoutId.');
  }

  return {
    automaticRetryCount,
    candidateLoadoutId: payload.candidateLoadoutId.trim(),
    firstAttemptAt: payload.firstAttemptAt,
    matchId: payload.matchId.trim(),
    participantId: payload.participantId.trim(),
    playerMessage: payload.playerMessage.trim(),
    priorConfirmedLoadoutId: payload.priorConfirmedLoadoutId ?? null,
    resolvedAt: payload.resolvedAt ?? null,
    resultingConfirmedLoadoutId: payload.resultingConfirmedLoadoutId ?? null,
    retrySourceAttemptId: payload.retrySourceAttemptId ?? null,
    saveAttemptId: payload.saveAttemptId.trim(),
    saveState
  };
}
