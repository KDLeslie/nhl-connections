/* Purpose: Build the UC-44 player-blocked validation error with opponent-facing context. */

import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE,
  createTurnValidationError
} from '../../api/errors/turnSubmissionErrors.js';

function formatBlockedCriterion({ blockedCriterionType, blockedCriterionValue }) {
  if (typeof blockedCriterionType !== 'string' || typeof blockedCriterionValue !== 'string') {
    return null;
  }

  const normalizedType = blockedCriterionType.trim().toLowerCase();
  const normalizedValue = blockedCriterionValue.trim();
  if (!normalizedValue) {
    return null;
  }

  if (normalizedType === 'team') {
    return `team "${normalizedValue}"`;
  }

  if (normalizedType === 'year') {
    return `year "${normalizedValue}"`;
  }

  return null;
}

/**
 * Create one powerup-blocked validation error.
 * @param {{
 *   blockedCriterionType?: string,
 *   blockedCriterionValue?: string,
 *   blockedPlayerName: string,
 *   blockingOpponentDisplayName: string,
 *   canonicalPlayerId?: string | null
 * }} input
 */
export function createPowerupBlockedValidationError(input) {
  const blockedCriterionText = formatBlockedCriterion(input);
  const criterionSentence = blockedCriterionText ? ` The active block targets ${blockedCriterionText}.` : '';

  return createTurnValidationError({
    blockedCriterionType: input.blockedCriterionType,
    blockedCriterionValue: input.blockedCriterionValue,
    blockedPlayerName: input.blockedPlayerName,
    blockingOpponentDisplayName: input.blockingOpponentDisplayName,
    canonicalPlayerId: input.canonicalPlayerId ?? null,
    message: `Player blocked: ${input.blockedPlayerName} cannot be used because ${input.blockingOpponentDisplayName} activated a blocking powerup.${criterionSentence} Choose a different player.`,
    nextStep: 'Choose a different player while the block is active.',
    nextStepClass: TURN_NEXT_STEP_CLASS.CHOOSE_DIFFERENT_PLAYER,
    reasonCategory: TURN_REASON_CATEGORY.POWERUP_BLOCKED,
    reasonCode: TURN_REASON_CODE.PLAYER_BLOCKED_BY_OPPONENT
  });
}
