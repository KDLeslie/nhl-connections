/* Purpose: Capture receive-time UC-40 action-validity decisions with canonical-check detail. */

/**
 * Create one action-validity evaluation.
 * @param {{
 *   actionId: string,
 *   canonicalRelationshipValid: boolean,
 *   evaluatedAt: string,
 *   gameplayRuleValid: boolean,
 *   participantId: string,
 *   sessionValid: boolean,
 *   timerStateEligible: boolean,
 *   turnOwnershipValid: boolean
 * }} input
 */
export function createActionValidityEvaluation(input) {
  const valid = Boolean(
    input.turnOwnershipValid &&
      input.timerStateEligible &&
      input.sessionValid &&
      input.gameplayRuleValid &&
      input.canonicalRelationshipValid
  );

  return {
    actionId: input.actionId,
    canonicalRelationshipValid: Boolean(input.canonicalRelationshipValid),
    evaluatedAt: input.evaluatedAt,
    gameplayRuleValid: Boolean(input.gameplayRuleValid),
    participantId: input.participantId,
    reasons: [
      !input.turnOwnershipValid ? 'turn_not_owned_by_participant' : null,
      !input.timerStateEligible ? 'timer_expired' : null,
      !input.sessionValid ? 'match_session_invalid' : null,
      !input.gameplayRuleValid ? 'gameplay_rule_invalid' : null,
      !input.canonicalRelationshipValid ? 'canonical_relationship_invalid' : null
    ].filter(Boolean),
    sessionValid: Boolean(input.sessionValid),
    timerStateEligible: Boolean(input.timerStateEligible),
    turnOwnershipValid: Boolean(input.turnOwnershipValid),
    valid
  };
}
