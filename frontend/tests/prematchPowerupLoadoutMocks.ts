/* Purpose: Build reusable UC-12 frontend mock payloads for picker, option card, and save-banner tests. */
import type {
  PrematchLoadoutSaveResult,
  PrematchPowerupOption,
  PrematchSelectionStateResult
} from '../src/services/prematchPowerupLoadoutTypes';

/**
 * Create one pre-match powerup option mock.
 */
export function createPrematchOptionMock(
  overrides: Partial<PrematchPowerupOption> = {}
): PrematchPowerupOption {
  return {
    availabilityState: 'available',
    description: 'Earn double score for your next valid chain submission.',
    displayName: 'Double Down',
    powerupId: 'powerup-double-down',
    selectable: true,
    unavailabilityReason: null,
    ...overrides
  };
}

/**
 * Create one selection-state success mock.
 */
export function createSelectionStateMock(
  overrides: Partial<PrematchSelectionStateResult> = {}
): PrematchSelectionStateResult {
  return {
    confirmationAllowed: true,
    currentConfirmedLoadout: null,
    currentSavedLoadoutMessage: 'No loadout is currently saved.',
    defaultAtMatchStartIfUnconfirmed: 'no_powerups',
    kind: 'selection_state',
    matchId: 'match-uc12',
    powerupOptions: [createPrematchOptionMock()],
    selectionDataState: 'available',
    selectionLimit: 2,
    setupWindowState: 'open',
    ...overrides
  };
}

/**
 * Create one save outcome mock.
 */
export function createSaveResultMock(
  overrides: Partial<PrematchLoadoutSaveResult> = {}
): PrematchLoadoutSaveResult {
  return {
    activeSavedChoice: true,
    confirmationMessage: 'Loadout confirmed and saved for this match.',
    confirmedAt: '2026-03-27T18:10:00.000Z',
    isIntentionalEmpty: false,
    kind: 'confirmed',
    loadoutId: 'loadout-uc12',
    replacedPreviousLoadout: false,
    saveStatus: 'confirmed',
    selectedPowerupIds: ['powerup-double-down'],
    selectionCount: 1,
    ...overrides
  } as PrematchLoadoutSaveResult;
}
