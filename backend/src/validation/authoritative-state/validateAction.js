/* Purpose: Evaluate UC-43 action validity, rejection class, and suspicious signals against current state. */

/**
 * Create the authoritative action validator.
 * @param {{
 *   canonicalRelationshipValidator: ReturnType<import('./validateCanonicalRelationship.js').createValidateCanonicalRelationship>
 * }} options
 */
export function createValidateAction({
  canonicalRelationshipValidator
}) {
  return {
    validate({ action, match, participantId }) {
      if (action?.payload && typeof action.payload !== 'object') {
        return { reasonCode: 'action_payload_invalid', validationStatus: 'rejected_invalid', valid: false };
      }

      if (action?.actorParticipantId && action.actorParticipantId !== participantId) {
        return { reasonCode: 'participant_spoof_detected', validationStatus: 'rejected_suspicious', valid: false };
      }

      if (action?.payload?.forceSuspicious === true || Number(action?.timerRemainingMs) < 0) {
        return { reasonCode: 'suspicious_payload_detected', validationStatus: 'rejected_suspicious', valid: false };
      }

      if (match.state.turnOwnerParticipantId !== participantId) {
        return { reasonCode: 'turn_not_owned_by_participant', validationStatus: 'rejected_out_of_turn', valid: false };
      }

      if (action?.gameplayRuleValid === false) {
        return { reasonCode: 'gameplay_rule_invalid', validationStatus: 'rejected_invalid', valid: false };
      }

      if (!canonicalRelationshipValidator.validate({ action, match })) {
        return { reasonCode: 'canonical_relationship_invalid', validationStatus: 'rejected_invalid', valid: false };
      }

      return { reasonCode: null, validationStatus: 'accepted', valid: true };
    }
  };
}

