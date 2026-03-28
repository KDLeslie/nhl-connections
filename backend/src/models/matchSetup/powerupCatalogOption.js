/* Purpose: Define one UC-12 pre-match powerup catalog option with availability normalization. */

export const POWERUP_AVAILABILITY_STATE = Object.freeze({
  AVAILABLE: 'available',
  MODE_INELIGIBLE: 'mode_ineligible'
});

const ALLOWED_AVAILABILITY_STATES = new Set(Object.values(POWERUP_AVAILABILITY_STATE));

function seemsLikeOneSentence(description) {
  const trimmed = description.trim();
  if (trimmed.length === 0) {
    return false;
  }

  const punctuationMatches = trimmed.match(/[.!?]/g) ?? [];
  return punctuationMatches.length <= 1;
}

/**
 * Create one visible powerup option for the pre-match picker.
 * @param {{
 *   availabilityState?: 'available' | 'mode_ineligible',
 *   description: string,
 *   displayName: string,
 *   lastEvaluatedAt: string,
 *   powerupId: string,
 *   selectable?: boolean,
 *   unavailabilityReason?: string | null
 * }} payload
 */
export function createPowerupCatalogOption(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A powerup option payload is required.');
  }

  if (typeof payload.powerupId !== 'string' || payload.powerupId.trim().length === 0) {
    throw new Error('powerupId is required.');
  }

  if (typeof payload.displayName !== 'string' || payload.displayName.trim().length === 0) {
    throw new Error('displayName is required.');
  }

  if (typeof payload.description !== 'string' || !seemsLikeOneSentence(payload.description)) {
    throw new Error('description must be one sentence.');
  }

  const availabilityState = payload.availabilityState ?? POWERUP_AVAILABILITY_STATE.AVAILABLE;
  if (!ALLOWED_AVAILABILITY_STATES.has(availabilityState)) {
    throw new Error('availabilityState must be available or mode_ineligible.');
  }

  const selectable =
    typeof payload.selectable === 'boolean'
      ? payload.selectable
      : availabilityState === POWERUP_AVAILABILITY_STATE.AVAILABLE;

  if (
    availabilityState === POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE &&
    (typeof payload.unavailabilityReason !== 'string' || payload.unavailabilityReason.trim().length === 0)
  ) {
    throw new Error('mode_ineligible options require an unavailabilityReason.');
  }

  if (availabilityState === POWERUP_AVAILABILITY_STATE.AVAILABLE && selectable !== true) {
    throw new Error('available options must be selectable.');
  }

  if (availabilityState === POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE && selectable !== false) {
    throw new Error('mode_ineligible options must not be selectable.');
  }

  if (typeof payload.lastEvaluatedAt !== 'string' || payload.lastEvaluatedAt.trim().length === 0) {
    throw new Error('lastEvaluatedAt is required.');
  }

  return {
    availabilityState,
    description: payload.description.trim(),
    displayName: payload.displayName.trim(),
    lastEvaluatedAt: payload.lastEvaluatedAt,
    powerupId: payload.powerupId.trim(),
    selectable,
    unavailabilityReason:
      availabilityState === POWERUP_AVAILABILITY_STATE.MODE_INELIGIBLE
        ? payload.unavailabilityReason
        : null
  };
}
