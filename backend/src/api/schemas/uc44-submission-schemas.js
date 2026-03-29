/* Purpose: Validate UC-44 retry, cancel, and signal request parameters for submission-scoped routes. */

function buildFieldError(field, reason, message) {
  return {
    field,
    message,
    reason
  };
}

function validatePathId(value, field, fieldErrors) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fieldErrors.push(
      buildFieldError(field, 'missing_required_field', `The ${field} parameter is required.`)
    );
    return null;
  }

  return value.trim();
}

export function validateSubmissionScopedParams(params = {}) {
  const fieldErrors = [];
  const matchId = validatePathId(params.matchId, 'matchId', fieldErrors);
  const submissionId = validatePathId(params.submissionId, 'submissionId', fieldErrors);

  return {
    fieldErrors,
    input:
      fieldErrors.length === 0
        ? {
            matchId,
            submissionId
          }
        : null,
    isValid: fieldErrors.length === 0
  };
}
