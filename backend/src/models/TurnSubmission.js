/* Purpose: Represent one authoritative UC-06 turn submission attempt. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create one turn submission model.
 * @param {{
 *   matchId: string,
 *   participantId: string,
 *   submissionId: string,
 *   submittedPlayerText: string,
 *   turnId: string
 * }} input
 */
export function createTurnSubmission(input) {
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.participantId, 'participantId');
  assertNonEmptyString(input.submissionId, 'submissionId');
  assertNonEmptyString(input.submittedPlayerText, 'submittedPlayerText');
  assertNonEmptyString(input.turnId, 'turnId');

  return {
    matchId: input.matchId.trim(),
    participantId: input.participantId.trim(),
    submissionId: input.submissionId.trim(),
    submittedPlayerText: input.submittedPlayerText.trim(),
    turnId: input.turnId.trim()
  };
}
