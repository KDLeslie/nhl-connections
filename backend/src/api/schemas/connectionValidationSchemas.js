/* Purpose: Validate UC-35 submission payloads before backend-owned connection checks run. */

function buildFieldError(field, reason, message) {
  return {
    field,
    message,
    reason
  };
}

function validateTrimmedString(value, field, fieldErrors) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fieldErrors.push(
      buildFieldError(field, 'missing_required_field', `The ${field} field is required.`)
    );
    return null;
  }

  return value.trim();
}

/**
 * Validate the connection-submission request payload.
 * @param {Record<string, unknown>} body
 */
export function validateConnectionSubmissionRequest(body = {}) {
  const fieldErrors = [];
  const submissionId = validateTrimmedString(body.submissionId, 'submissionId', fieldErrors);
  const submittedPlayerText = validateTrimmedString(
    body.submittedPlayerText,
    'submittedPlayerText',
    fieldErrors
  );
  const turnId = validateTrimmedString(body.turnId, 'turnId', fieldErrors);

  if (submittedPlayerText && submittedPlayerText.length > 80) {
    fieldErrors.push(
      buildFieldError(
        'submittedPlayerText',
        'max_length_exceeded',
        'Submitted player names must be 80 characters or fewer.'
      )
    );
  }

  return {
    fieldErrors,
    input:
      fieldErrors.length === 0
        ? {
            submissionId,
            submittedPlayerText,
            turnId
          }
        : null,
    isValid: fieldErrors.length === 0
  };
}
