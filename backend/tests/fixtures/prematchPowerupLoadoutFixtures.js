/* Purpose: Provide deterministic UC-12 fixture builders for sessions, options, and loadout save payloads. */
import {
  createMatchPowerupLoadout,
  MATCH_POWERUP_LOADOUT_STATE
} from '../../src/models/matchSetup/matchPowerupLoadout.js';
import {
  createPowerupCatalogOption,
  POWERUP_AVAILABILITY_STATE
} from '../../src/models/matchSetup/powerupCatalogOption.js';
import {
  createUpcomingMatchSetupSession,
  SELECTION_DATA_STATE,
  SETUP_WINDOW_STATE
} from '../../src/models/matchSetup/upcomingMatchSetupSession.js';

/**
 * Build one deterministic pre-match setup session fixture.
 * @param {Partial<ReturnType<typeof createUpcomingMatchSetupSession>>} overrides
 */
export function createPrematchSessionFixture(overrides = {}) {
  return createUpcomingMatchSetupSession({
    matchId: 'match-uc12',
    participantId: 'account:participant-1',
    participantRole: 'registered_user',
    matchMode: 'ranked_head_to_head',
    selectionLimit: 2,
    setupWindowState: SETUP_WINDOW_STATE.OPEN,
    selectionDataState: SELECTION_DATA_STATE.AVAILABLE,
    updatedAt: '2026-03-27T18:00:00.000Z',
    ...overrides
  });
}

/**
 * Build one visible powerup option fixture.
 * @param {Partial<ReturnType<typeof createPowerupCatalogOption>>} overrides
 */
export function createPowerupOptionFixture(overrides = {}) {
  return createPowerupCatalogOption({
    powerupId: 'powerup-double-down',
    displayName: 'Double Down',
    description: 'Earn double score for your next valid chain submission.',
    availabilityState: POWERUP_AVAILABILITY_STATE.AVAILABLE,
    unavailabilityReason: null,
    lastEvaluatedAt: '2026-03-27T18:00:00.000Z',
    ...overrides
  });
}

/**
 * Build one confirmed loadout fixture.
 * @param {Partial<ReturnType<typeof createMatchPowerupLoadout>>} overrides
 */
export function createConfirmedLoadoutFixture(overrides = {}) {
  return createMatchPowerupLoadout({
    loadoutId: 'loadout-uc12-confirmed',
    matchId: 'match-uc12',
    participantId: 'account:participant-1',
    selectedPowerupIds: ['powerup-double-down'],
    loadoutState: MATCH_POWERUP_LOADOUT_STATE.CONFIRMED,
    confirmedAt: '2026-03-27T18:01:00.000Z',
    supersededByLoadoutId: null,
    ...overrides
  });
}

/**
 * Build one PUT save request payload fixture.
 * @param {string[]} selectedPowerupIds
 */
export function createLoadoutSavePayloadFixture(selectedPowerupIds = ['powerup-double-down']) {
  return {
    selectedPowerupIds: [...selectedPowerupIds]
  };
}
