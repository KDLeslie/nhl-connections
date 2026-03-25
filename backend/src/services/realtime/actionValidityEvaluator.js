/* Purpose: Evaluate UC-40 receive-time action validity, including canonical NHL relationship checks. */
import { createActionValidityEvaluation } from '../../models/realtime/actionValidityEvaluation.js';

/**
 * Create the realtime action-validity evaluator.
 * @param {{
 *   canonicalRelationshipValidator?: { validateAction: (options: { action: Record<string, unknown>, match: Record<string, unknown>, participantId: string }) => boolean },
 *   gameplayRuleValidator?: { validateAction: (options: { action: Record<string, unknown>, match: Record<string, unknown>, participantId: string }) => boolean }
 * }} options
 */
export function createActionValidityEvaluator({
  canonicalRelationshipValidator = {
    validateAction() {
      return true;
    }
  },
  gameplayRuleValidator = {
    validateAction() {
      return true;
    }
  }
} = {}) {
  return {
    evaluate({ action, actionId, match, participantId, sessionValid = true }) {
      const turnOwnershipValid = match.state.turnOwnerParticipantId === participantId;
      const timerStateEligible = Number(match.state.timerRemainingMs ?? 1) > 0;
      const gameplayRuleValid = gameplayRuleValidator.validateAction({
        action,
        match,
        participantId
      });
      const canonicalRelationshipValid = canonicalRelationshipValidator.validateAction({
        action,
        match,
        participantId
      });

      return createActionValidityEvaluation({
        actionId,
        canonicalRelationshipValid,
        evaluatedAt: match.now,
        gameplayRuleValid,
        participantId,
        sessionValid,
        timerStateEligible,
        turnOwnershipValid
      });
    }
  };
}
