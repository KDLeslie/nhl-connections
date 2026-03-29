/* Purpose: Build deterministic UC-12 validation outcomes for candidate pre-match loadouts. */

export const LOADOUT_VALIDATION_STATE = Object.freeze({
  CONTAINS_MODE_INELIGIBLE: 'contains_mode_ineligible',
  OVER_LIMIT: 'over_limit',
  SELECTION_DATA_UNAVAILABLE: 'selection_data_unavailable',
  SETUP_WINDOW_LOCKED: 'setup_window_locked',
  VALID: 'valid'
});

const ALLOWED_VALIDATION_STATES = new Set(Object.values(LOADOUT_VALIDATION_STATE));

/**
 * Create one loadout-validation result.
 * @param {{
 *   candidatePowerupIds: string[],
 *   evaluatedAt: string,
 *   invalidPowerupIds?: string[],
 *   matchId: string,
 *   messageText: string,
 *   participantId: string,
 *   validationId: string,
 *   validationState: 'valid' | 'over_limit' | 'contains_mode_ineligible' | 'selection_data_unavailable' | 'setup_window_locked'
 * }} payload
 */
export function createLoadoutValidationResult(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A validation payload is required.');
  }

  if (typeof payload.validationId !== 'string' || payload.validationId.trim().length === 0) {
    throw new Error('validationId is required.');
  }

  if (!ALLOWED_VALIDATION_STATES.has(payload.validationState)) {
    throw new Error('validationState is invalid.');
  }

  if (typeof payload.matchId !== 'string' || payload.matchId.trim().length === 0) {
    throw new Error('matchId is required.');
  }

  if (typeof payload.participantId !== 'string' || payload.participantId.trim().length === 0) {
    throw new Error('participantId is required.');
  }

  if (!Array.isArray(payload.candidatePowerupIds)) {
    throw new Error('candidatePowerupIds must be an array.');
  }

  if (!Array.isArray(payload.invalidPowerupIds ?? [])) {
    throw new Error('invalidPowerupIds must be an array when present.');
  }

  const invalidPowerupIds = payload.invalidPowerupIds ?? [];
  if (
    payload.validationState === LOADOUT_VALIDATION_STATE.CONTAINS_MODE_INELIGIBLE &&
    invalidPowerupIds.length === 0
  ) {
    throw new Error('contains_mode_ineligible requires invalidPowerupIds.');
  }

  if (
    payload.validationState !== LOADOUT_VALIDATION_STATE.CONTAINS_MODE_INELIGIBLE &&
    invalidPowerupIds.length > 0
  ) {
    throw new Error('invalidPowerupIds is only allowed for contains_mode_ineligible.');
  }

  if (typeof payload.messageText !== 'string' || payload.messageText.trim().length === 0) {
    throw new Error('messageText is required.');
  }

  if (typeof payload.evaluatedAt !== 'string' || payload.evaluatedAt.trim().length === 0) {
    throw new Error('evaluatedAt is required.');
  }

  return {
    candidatePowerupIds: [...payload.candidatePowerupIds],
    evaluatedAt: payload.evaluatedAt,
    invalidPowerupIds: [...invalidPowerupIds],
    matchId: payload.matchId.trim(),
    messageText: payload.messageText.trim(),
    participantId: payload.participantId.trim(),
    validationId: payload.validationId.trim(),
    validationState: payload.validationState
  };
}
