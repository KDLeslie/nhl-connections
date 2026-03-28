/* Purpose: Build the structured rejection payloads required by the single-player practice contract. */
import {
  PRACTICE_NEXT_STEP,
  PRACTICE_REASON_CATEGORY,
  PRACTICE_SUBMISSION_OUTCOME
} from '../types.js';

const REJECTION_PAYLOADS = Object.freeze({
  [PRACTICE_REASON_CATEGORY.DEPENDENCY_UNAVAILABLE]: {
    message: 'Player validation is temporarily unavailable. Your progress is unchanged. Retry this submission.',
    nextStep: PRACTICE_NEXT_STEP.RETRY_SUBMISSION,
    status: 503,
    submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_DEPENDENCY_UNAVAILABLE
  },
  [PRACTICE_REASON_CATEGORY.INVALID_PLAYER]: {
    message: 'That player could not be recognized. Your progress is unchanged. Submit a recognized NHL player.',
    nextStep: PRACTICE_NEXT_STEP.SUBMIT_RECOGNIZED_PLAYER,
    status: 400,
    submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_INVALID_PLAYER
  },
  [PRACTICE_REASON_CATEGORY.NOT_TEAMMATE]: {
    message: 'That player is not a valid teammate of the current player. Your progress is unchanged. Submit a valid teammate.',
    nextStep: PRACTICE_NEXT_STEP.SUBMIT_VALID_TEAMMATE,
    status: 422,
    submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_NOT_TEAMMATE
  },
  [PRACTICE_REASON_CATEGORY.REPEATED_PLAYER]: {
    message: 'That player is already in your chain. Your progress is unchanged. Submit a new player.',
    nextStep: PRACTICE_NEXT_STEP.SUBMIT_NEW_PLAYER,
    status: 409,
    submissionOutcome: PRACTICE_SUBMISSION_OUTCOME.REJECTED_REPEATED_PLAYER
  }
});

/**
 * Create the UC-30 rejection payload builder.
 */
export function createRejectionPayloadBuilder() {
  return {
    /**
     * Build one structured rejection payload for the supplied reason category.
     * @param {{
     *   message?: string,
     *   reasonCategory: 'dependency_unavailable' | 'invalid_player' | 'not_teammate' | 'repeated_player'
     * }} options
     */
    build({ message, reasonCategory }) {
      const definition = REJECTION_PAYLOADS[reasonCategory];
      if (!definition) {
        throw new Error(`Unsupported practice rejection category: ${reasonCategory}`);
      }

      return {
        status: definition.status,
        body: {
          message: message ?? definition.message,
          nextStep: definition.nextStep,
          progressUnchanged: true,
          reasonCategory,
          stateChanged: false,
          submissionOutcome: definition.submissionOutcome
        }
      };
    }
  };
}
