/* Purpose: Apply UC-12 one-automatic-retry save recovery semantics for transient pre-match persistence failures. */
import { LOADOUT_SAVE_STATE } from '../../models/matchSetup/loadoutSaveAttempt.js';
import { SETUP_WINDOW_STATE } from '../../models/matchSetup/upcomingMatchSetupSession.js';

export const PREMATCH_SAVE_TEMPORARY_FAILURE_CODE = 'PREMATCH_SAVE_TEMPORARY_FAILURE';

function isTemporarySaveFailure(error) {
  return error instanceof Error && error.name === PREMATCH_SAVE_TEMPORARY_FAILURE_CODE;
}

/**
 * Create one temporary-save recovery policy service.
 * @param {{
 *   clock: { now: () => Date }
 * }} options
 */
export function createPrematchPowerupSaveRecoveryService({ clock }) {
  /**
   * Attempt save with one automatic retry before manual-retry-required fallback.
   * @param {{
   *   isSetupWindowOpen: () => boolean,
   *   saveOnce: () => Promise<{
   *     confirmedLoadoutId: string
   *   }>
   * }} options
   */
  async function recoverSave({ isSetupWindowOpen, saveOnce }) {
    try {
      const firstAttempt = await saveOnce();
      return {
        automaticRetryCount: 0,
        recoveredAt: clock.now().toISOString(),
        resultingConfirmedLoadoutId: firstAttempt.confirmedLoadoutId,
        saveState: LOADOUT_SAVE_STATE.CONFIRMED
      };
    } catch (firstError) {
      if (!isTemporarySaveFailure(firstError)) {
        throw firstError;
      }
    }

    if (!isSetupWindowOpen()) {
      return {
        automaticRetryCount: 1,
        recoveredAt: clock.now().toISOString(),
        resultingConfirmedLoadoutId: null,
        saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
      };
    }

    try {
      const secondAttempt = await saveOnce();
      return {
        automaticRetryCount: 1,
        recoveredAt: clock.now().toISOString(),
        resultingConfirmedLoadoutId: secondAttempt.confirmedLoadoutId,
        saveState: LOADOUT_SAVE_STATE.CONFIRMED
      };
    } catch (secondError) {
      if (!isTemporarySaveFailure(secondError)) {
        throw secondError;
      }
    }

    if (!isSetupWindowOpen()) {
      return {
        automaticRetryCount: 1,
        recoveredAt: clock.now().toISOString(),
        resultingConfirmedLoadoutId: null,
        saveState: LOADOUT_SAVE_STATE.FAILED_WINDOW_LOCKED
      };
    }

    return {
      automaticRetryCount: 1,
      recoveredAt: clock.now().toISOString(),
      resultingConfirmedLoadoutId: null,
      saveState: LOADOUT_SAVE_STATE.MANUAL_RETRY_REQUIRED
    };
  }

  /**
   * Build one marked temporary-failure error for save simulation or persistence wrappers.
   * @param {string} message
   */
  function createTemporarySaveFailure(message = 'Pre-match loadout save is temporarily unavailable.') {
    const error = new Error(message);
    error.name = PREMATCH_SAVE_TEMPORARY_FAILURE_CODE;
    return error;
  }

  /**
   * Resolve whether this setup window state accepts save or manual retry actions.
   * @param {'open' | 'locked' | 'started'} setupWindowState
   */
  function isSetupWindowOpen(setupWindowState) {
    return setupWindowState === SETUP_WINDOW_STATE.OPEN;
  }

  return {
    createTemporarySaveFailure,
    isSetupWindowOpen,
    recoverSave
  };
}
