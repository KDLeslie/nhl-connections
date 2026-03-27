/* Purpose: Build the UC-44 player-blocked validation error with opponent-facing context. */

import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE,
  createTurnValidationError
} from '../../api/errors/turnSubmissionErrors.js';

/**
 * Create one powerup-blocked validation error.
 * @param {{
 *   blockedPlayerName: string,
 *   blockingOpponentDisplayName: string,
 *   canonicalPlayerId?: string | null
 * }} input
 */
export function createPowerupBlockedValidationError(input) {
  return createTurnValidationError({
    blockedPlayerName: input.blockedPlayerName,
    blockingOpponentDisplayName: input.blockingOpponentDisplayName,
    canonicalPlayerId: input.canonicalPlayerId ?? null,
    message: `Player blocked: ${input.blockedPlayerName} cannot be used because ${input.blockingOpponentDisplayName} activated a blocking powerup. Choose a different player.`,
    nextStep: 'Choose a different player while the block is active.',
    nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
    reasonCategory: TURN_REASON_CATEGORY.POWERUP_BLOCKED,
    reasonCode: TURN_REASON_CODE.PLAYER_BLOCKED_BY_OPPONENT
  });
}
