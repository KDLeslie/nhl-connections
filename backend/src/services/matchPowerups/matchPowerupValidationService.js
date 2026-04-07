/* Purpose: Apply UC-13 target and optional graph-sensitive validation rules to activation candidates. */
import { createPowerupTargetEvaluation } from '../../models/matchPowerups/powerupTargetEvaluation.js';

/**
 * Create the target and graph-sensitive validation service.
 * @param {{
 *   clock: { now: () => Date },
 *   validateGraphRelationship?: (input: {
 *     matchId: string,
 *     participantId: string,
 *     powerupId: string,
 *     target: Record<string, unknown>
 *   }) => boolean
 * }} options
 */
export function createMatchPowerupValidationService({
  clock,
  validateGraphRelationship = () => true
}) {
  function evaluateBasicTargetValidity({ powerup, target }) {
    if (!powerup.requiresTarget) {
      return {
        failureReason: target ? 'target_not_required' : 'none',
        targetValid: true
      };
    }

    if (!target || typeof target !== 'object') {
      return {
        failureReason: 'target_missing',
        targetValid: false
      };
    }

    if (Array.isArray(powerup.validTargetParticipantIds)) {
      if (
        typeof target.participantId !== 'string' ||
        !powerup.validTargetParticipantIds.includes(target.participantId)
      ) {
        return {
          failureReason: 'target_invalid_for_match_state',
          targetValid: false
        };
      }
    }

    if (target.valid === false) {
      return {
        failureReason: 'target_invalid_for_match_state',
        targetValid: false
      };
    }

    return {
      failureReason: 'none',
      targetValid: true
    };
  }

  return {
    evaluateTarget({
      activationRequestId,
      matchId,
      participantId,
      powerup,
      target
    }) {
      const basicResult = evaluateBasicTargetValidity({
        powerup,
        target
      });

      if (
        basicResult.targetValid &&
        powerup.requiresGraphValidation === true &&
        powerup.requiresTarget === true &&
        target
      ) {
        const graphValidationPassed = validateGraphRelationship({
          matchId,
          participantId,
          powerupId: powerup.powerupId,
          target
        });

        if (!graphValidationPassed) {
          return createPowerupTargetEvaluation({
            activationRequestId,
            evaluatedAt: clock.now().toISOString(),
            failureReason: 'target_invalid_for_match_state',
            targetRequired: true,
            targetValid: false
          });
        }
      }

      return createPowerupTargetEvaluation({
        activationRequestId,
        evaluatedAt: clock.now().toISOString(),
        failureReason: basicResult.failureReason,
        targetRequired: powerup.requiresTarget === true,
        targetValid: basicResult.targetValid
      });
    }
  };
}
