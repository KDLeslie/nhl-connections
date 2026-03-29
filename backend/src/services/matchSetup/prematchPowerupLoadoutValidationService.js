/* Purpose: Validate UC-12 candidate pre-match loadouts against window, availability, and selection-limit rules. */
import {
  createLoadoutValidationResult,
  LOADOUT_VALIDATION_STATE
} from '../../models/matchSetup/loadoutValidationResult.js';
import { POWERUP_AVAILABILITY_STATE } from '../../models/matchSetup/powerupCatalogOption.js';
import {
  SELECTION_DATA_STATE,
  SETUP_WINDOW_STATE
} from '../../models/matchSetup/upcomingMatchSetupSession.js';

/**
 * Create the pre-match loadout validation service.
 * @param {{
 *   clock: { now: () => Date },
 *   idGenerator?: () => string
 * }} options
 */
export function createPrematchPowerupLoadoutValidationService({
  clock,
  idGenerator = () => `validation-${clock.now().getTime()}`
}) {
  /**
   * Validate one candidate pre-match loadout.
   * @param {{
   *   candidatePowerupIds: string[],
   *   optionsByPowerupId: Map<string, import('../../models/matchSetup/powerupCatalogOption.js').createPowerupCatalogOption>,
   *   session: ReturnType<import('../../models/matchSetup/upcomingMatchSetupSession.js').createUpcomingMatchSetupSession>
   * }} options
   */
  function validate({ candidatePowerupIds, optionsByPowerupId, session }) {
    const evaluatedAt = clock.now().toISOString();
    const candidate = [...candidatePowerupIds];

    if (session.setupWindowState !== SETUP_WINDOW_STATE.OPEN) {
      return createLoadoutValidationResult({
        candidatePowerupIds: candidate,
        evaluatedAt,
        matchId: session.matchId,
        messageText: 'Match setup is locked. New loadout confirmations are not accepted.',
        participantId: session.participantId,
        validationId: idGenerator(),
        validationState: LOADOUT_VALIDATION_STATE.SETUP_WINDOW_LOCKED
      });
    }

    if (session.selectionDataState !== SELECTION_DATA_STATE.AVAILABLE) {
      return createLoadoutValidationResult({
        candidatePowerupIds: candidate,
        evaluatedAt,
        matchId: session.matchId,
        messageText:
          'Pre-match powerup selection is temporarily unavailable until current option data is restored.',
        participantId: session.participantId,
        validationId: idGenerator(),
        validationState: LOADOUT_VALIDATION_STATE.SELECTION_DATA_UNAVAILABLE
      });
    }

    if (candidate.length > session.selectionLimit) {
      return createLoadoutValidationResult({
        candidatePowerupIds: candidate,
        evaluatedAt,
        matchId: session.matchId,
        messageText: `Selection limit is ${session.selectionLimit}. The extra choice was not saved.`,
        participantId: session.participantId,
        validationId: idGenerator(),
        validationState: LOADOUT_VALIDATION_STATE.OVER_LIMIT
      });
    }

    const invalidPowerupIds = candidate.filter((powerupId) => {
      const option = optionsByPowerupId.get(powerupId);
      if (!option) {
        return true;
      }

      return option.availabilityState !== POWERUP_AVAILABILITY_STATE.AVAILABLE || option.selectable !== true;
    });

    if (invalidPowerupIds.length > 0) {
      return createLoadoutValidationResult({
        candidatePowerupIds: candidate,
        evaluatedAt,
        invalidPowerupIds,
        matchId: session.matchId,
        messageText: 'One or more selected powerups are not eligible for this match mode.',
        participantId: session.participantId,
        validationId: idGenerator(),
        validationState: LOADOUT_VALIDATION_STATE.CONTAINS_MODE_INELIGIBLE
      });
    }

    return createLoadoutValidationResult({
      candidatePowerupIds: candidate,
      evaluatedAt,
      matchId: session.matchId,
      messageText: 'Loadout is valid and ready to save.',
      participantId: session.participantId,
      validationId: idGenerator(),
      validationState: LOADOUT_VALIDATION_STATE.VALID
    });
  }

  return {
    validate
  };
}
