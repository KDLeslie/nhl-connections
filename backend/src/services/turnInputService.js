/* Purpose: Validate UC-06 turn input and normalize ambiguous-candidate payloads. */
import {
  TURN_NEXT_STEP_CLASS,
  TURN_REASON_CATEGORY,
  TURN_REASON_CODE,
  createTurnValidationError
} from '../api/errors/turnSubmissionErrors.js';
import { createDisambiguationCandidate } from '../models/DisambiguationCandidate.js';

const VALID_SUBMITTED_PLAYER_TEXT_PATTERN = /^[\p{L}\p{M}' -]+$/u;

/**
 * Create the turn-input service.
 */
export function createTurnInputService() {
  return {
    createAmbiguousDisambiguationPayload({ candidates, resolvedAt }) {
      const normalizedCandidates = (candidates ?? []).map((candidate) =>
        createDisambiguationCandidate({
          birthYear: candidate.birthYear,
          candidateId: candidate.canonicalPlayerId ?? candidate.candidateId,
          displayName: candidate.displayName,
          position: candidate.position,
          seasonLabel: candidate.seasonLabel,
          teamDisplayName: candidate.teamDisplayName
        })
      );

      return {
        candidates: normalizedCandidates,
        expiresAt: new Date(Date.parse(resolvedAt) + 60_000).toISOString()
      };
    },
    resolveCandidateFromDisambiguation({ candidateId, disambiguation }) {
      return (disambiguation?.candidates ?? []).find(
        (candidate) => candidate.candidateId === candidateId
      ) ?? null;
    },
    validateSubmittedPlayerText(submittedPlayerText) {
      const trimmed = typeof submittedPlayerText === 'string' ? submittedPlayerText.trim() : '';

      if (trimmed.length === 0 || trimmed.length > 60 || !VALID_SUBMITTED_PLAYER_TEXT_PATTERN.test(trimmed)) {
        return {
          error: createTurnValidationError({
            message:
              'Names must be 1-60 characters and only include letters, spaces, hyphen, or apostrophe.',
            nextStep: 'Correct the name format and submit again.',
            nextStepClass: TURN_NEXT_STEP_CLASS.CORRECT_INPUT,
            reasonCategory: TURN_REASON_CATEGORY.RULE_VIOLATION,
            reasonCode: TURN_REASON_CODE.INVALID_SUBMITTED_PLAYER_TEXT
          }),
          isValid: false,
          normalizedText: trimmed
        };
      }

      return {
        error: null,
        isValid: true,
        normalizedText: trimmed
      };
    }
  };
}
