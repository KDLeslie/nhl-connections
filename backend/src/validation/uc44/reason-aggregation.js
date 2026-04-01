/* Purpose: Aggregate UC-44 duplicate, invalid-connection, and blocked-player failures into one rejection set. */

import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE,
  createTurnValidationError
} from '../../api/errors/turnSubmissionErrors.js';
import { createPowerupBlockedValidationError } from './powerup-blocked-message.js';

/**
 * Aggregate all applicable validation failures for one canonical submission.
 * @param {{
 *   canonicalPlayerId: string,
 *   currentPlayerName: string,
 *   duplicate?: { priorChainEntryId: string, priorOrderIndex: number } | null,
 *   invalidConnection?: boolean,
 *   powerupBlock?: {
 *     blockedCriterionType?: string,
 *     blockedCriterionValue?: string,
 *     blockedPlayerName: string,
 *     blockingOpponentDisplayName: string
 *   } | null,
 *   submittedPlayerName: string,
 *   unsupportedLeague?: boolean
 * }} input
 */
export function aggregateValidationErrors({
  canonicalPlayerId,
  currentPlayerName,
  duplicate = null,
  invalidConnection = false,
  powerupBlock = null,
  submittedPlayerName,
  unsupportedLeague = false
}) {
  const errors = [];

  if (duplicate) {
    errors.push(
      createTurnValidationError({
        canonicalPlayerId,
        message: `Duplicate submission: ${submittedPlayerName} has already been used in this match. Choose a different player.`,
        nextStep: 'Choose a different player who is not already in the match chain.',
        nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
        priorChainEntryId: duplicate.priorChainEntryId,
        priorOrderIndex: duplicate.priorOrderIndex,
        reasonCategory: TURN_REASON_CATEGORY.DUPLICATE_SUBMISSION,
        reasonCode: TURN_REASON_CODE.DUPLICATE_PLAYER_IN_CHAIN
      })
    );
  }

  if (invalidConnection) {
    errors.push(
      createTurnValidationError({
        canonicalPlayerId,
        message: unsupportedLeague
          ? `Invalid connection: ${submittedPlayerName} does not have a supported NHL teammate overlap with ${currentPlayerName}. Choose a different player.`
          : `Invalid connection: ${submittedPlayerName} was not a teammate of ${currentPlayerName}. Choose a different player.`,
        nextStep: 'Choose a different player with a verified NHL teammate connection.',
        nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
        reasonCategory: TURN_REASON_CATEGORY.INVALID_CONNECTION,
        reasonCode: unsupportedLeague
          ? TURN_REASON_CODE.UNSUPPORTED_LEAGUE
          : TURN_REASON_CODE.NO_QUALIFYING_TEAMMATE_OVERLAP
      })
    );
  }

  if (powerupBlock) {
    errors.push(
      createPowerupBlockedValidationError({
        blockedCriterionType: powerupBlock.blockedCriterionType,
        blockedCriterionValue: powerupBlock.blockedCriterionValue,
        blockedPlayerName: powerupBlock.blockedPlayerName,
        blockingOpponentDisplayName: powerupBlock.blockingOpponentDisplayName,
        canonicalPlayerId
      })
    );
  }

  return errors;
}
