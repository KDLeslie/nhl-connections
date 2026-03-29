/* Purpose: Define and validate one participant-scoped UC-12 pre-match setup session snapshot. */

export const SETUP_WINDOW_STATE = Object.freeze({
  LOCKED: 'locked',
  OPEN: 'open',
  STARTED: 'started'
});

export const SELECTION_DATA_STATE = Object.freeze({
  AVAILABLE: 'available',
  TEMPORARILY_UNAVAILABLE: 'temporarily_unavailable'
});

export const DEFAULT_UNCONFIRMED_LOADOUT = 'no_powerups';

const ALLOWED_PARTICIPANT_ROLES = new Set(['guest_user', 'registered_user']);
const ALLOWED_SETUP_WINDOW_STATES = new Set(Object.values(SETUP_WINDOW_STATE));
const ALLOWED_SELECTION_DATA_STATES = new Set(Object.values(SELECTION_DATA_STATE));

/**
 * Create one immutable setup-session snapshot with normalized defaults.
 * @param {{
 *   currentConfirmedLoadoutId?: string | null,
 *   defaultAtMatchStartIfUnconfirmed?: 'no_powerups',
 *   matchId: string,
 *   matchMode: string,
 *   matchStartLoadoutRecordId?: string | null,
 *   participantId: string,
 *   participantRole: 'guest_user' | 'registered_user',
 *   selectionDataState?: 'available' | 'temporarily_unavailable',
 *   selectionLimit: number,
 *   setupWindowState?: 'open' | 'locked' | 'started',
 *   updatedAt: string
 * }} payload
 */
export function createUpcomingMatchSetupSession(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('A setup-session payload is required.');
  }

  if (typeof payload.matchId !== 'string' || payload.matchId.trim().length === 0) {
    throw new Error('matchId is required.');
  }

  if (typeof payload.participantId !== 'string' || payload.participantId.trim().length === 0) {
    throw new Error('participantId is required.');
  }

  if (!ALLOWED_PARTICIPANT_ROLES.has(payload.participantRole)) {
    throw new Error('participantRole must be guest_user or registered_user.');
  }

  if (typeof payload.matchMode !== 'string' || payload.matchMode.trim().length === 0) {
    throw new Error('matchMode is required.');
  }

  if (!Number.isInteger(payload.selectionLimit) || payload.selectionLimit < 0) {
    throw new Error('selectionLimit must be a non-negative integer.');
  }

  const setupWindowState = payload.setupWindowState ?? SETUP_WINDOW_STATE.OPEN;
  if (!ALLOWED_SETUP_WINDOW_STATES.has(setupWindowState)) {
    throw new Error('setupWindowState must be open, locked, or started.');
  }

  const selectionDataState = payload.selectionDataState ?? SELECTION_DATA_STATE.AVAILABLE;
  if (!ALLOWED_SELECTION_DATA_STATES.has(selectionDataState)) {
    throw new Error('selectionDataState must be available or temporarily_unavailable.');
  }

  const defaultAtMatchStartIfUnconfirmed =
    payload.defaultAtMatchStartIfUnconfirmed ?? DEFAULT_UNCONFIRMED_LOADOUT;
  if (defaultAtMatchStartIfUnconfirmed !== DEFAULT_UNCONFIRMED_LOADOUT) {
    throw new Error('defaultAtMatchStartIfUnconfirmed must remain no_powerups.');
  }

  if (typeof payload.updatedAt !== 'string' || payload.updatedAt.trim().length === 0) {
    throw new Error('updatedAt is required.');
  }

  return {
    currentConfirmedLoadoutId: payload.currentConfirmedLoadoutId ?? null,
    defaultAtMatchStartIfUnconfirmed,
    matchId: payload.matchId,
    matchMode: payload.matchMode,
    matchStartLoadoutRecordId: payload.matchStartLoadoutRecordId ?? null,
    participantId: payload.participantId,
    participantRole: payload.participantRole,
    selectionDataState,
    selectionLimit: payload.selectionLimit,
    setupWindowState,
    updatedAt: payload.updatedAt
  };
}
