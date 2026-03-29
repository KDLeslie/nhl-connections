/* Purpose: Define one match-scoped pre-match loadout record and normalize lifecycle fields. */

export const MATCH_POWERUP_LOADOUT_STATE = Object.freeze({
  ACTIVE_AT_MATCH_START: 'active_at_match_start',
  CONFIRMED: 'confirmed',
  DRAFT: 'draft',
  SUPERSEDED: 'superseded'
});

const ALLOWED_LOADOUT_STATES = new Set(Object.values(MATCH_POWERUP_LOADOUT_STATE));

/**
 * Create one pre-match loadout record.
 * @param {{
 *   confirmedAt?: string | null,
 *   isIntentionalEmpty?: boolean,
 *   loadoutId: string,
 *   loadoutState?: 'draft' | 'confirmed' | 'superseded' | 'active_at_match_start',
 *   matchId: string,
 *   participantId: string,
 *   selectedPowerupIds: string[],
 *   supersededByLoadoutId?: string | null
 * }} payload
 */
export function createMatchPowerupLoadout(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A match loadout payload is required.');
  }

  if (typeof payload.loadoutId !== 'string' || payload.loadoutId.trim().length === 0) {
    throw new Error('loadoutId is required.');
  }

  if (typeof payload.matchId !== 'string' || payload.matchId.trim().length === 0) {
    throw new Error('matchId is required.');
  }

  if (typeof payload.participantId !== 'string' || payload.participantId.trim().length === 0) {
    throw new Error('participantId is required.');
  }

  if (!Array.isArray(payload.selectedPowerupIds)) {
    throw new Error('selectedPowerupIds must be an array.');
  }

  const loadoutState = payload.loadoutState ?? MATCH_POWERUP_LOADOUT_STATE.DRAFT;
  if (!ALLOWED_LOADOUT_STATES.has(loadoutState)) {
    throw new Error('loadoutState is invalid.');
  }

  const normalizedIds = payload.selectedPowerupIds.map((powerupId) => {
    if (typeof powerupId !== 'string' || powerupId.trim().length === 0) {
      throw new Error('selectedPowerupIds values must be non-empty strings.');
    }

    return powerupId.trim();
  });

  const selectionCount = normalizedIds.length;
  const isIntentionalEmpty =
    typeof payload.isIntentionalEmpty === 'boolean'
      ? payload.isIntentionalEmpty
      : selectionCount === 0;

  if (isIntentionalEmpty && selectionCount !== 0) {
    throw new Error('isIntentionalEmpty may only be true when no powerups are selected.');
  }

  return {
    confirmedAt: payload.confirmedAt ?? null,
    isIntentionalEmpty,
    loadoutId: payload.loadoutId.trim(),
    loadoutState,
    matchId: payload.matchId.trim(),
    participantId: payload.participantId.trim(),
    selectedPowerupIds: normalizedIds,
    selectionCount,
    supersededByLoadoutId: payload.supersededByLoadoutId ?? null
  };
}
