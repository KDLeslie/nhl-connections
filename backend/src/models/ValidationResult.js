/* Purpose: Normalize authoritative UC-06 validation outcomes into one typed record. */

/**
 * Create one immutable validation-result model.
 * @param {{
 *   stateChanged: boolean,
 *   submissionId: string,
 *   turnAdvanced: boolean,
 *   validationStatus: string
 * }} input
 */
export function createValidationResult(input) {
  if (typeof input.submissionId !== 'string' || input.submissionId.trim().length === 0) {
    throw new TypeError('submissionId must be a non-empty string.');
  }

  if (typeof input.stateChanged !== 'boolean' || typeof input.turnAdvanced !== 'boolean') {
    throw new TypeError('stateChanged and turnAdvanced must be booleans.');
  }

  if (typeof input.validationStatus !== 'string' || input.validationStatus.trim().length === 0) {
    throw new TypeError('validationStatus must be a non-empty string.');
  }

  return {
    stateChanged: input.stateChanged,
    submissionId: input.submissionId.trim(),
    turnAdvanced: input.turnAdvanced,
    validationStatus: input.validationStatus.trim()
  };
}
