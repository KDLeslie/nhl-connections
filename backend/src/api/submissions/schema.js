/* Purpose: Validate UC-45 submission payloads and submission-scoped params. */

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

function validateOptionalCanonicalPlayerId(value, field, fieldErrors) {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    fieldErrors.push(
      buildFieldError(field, 'invalid_field_type', `The ${field} field must be a string.`)
    );
    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  if (trimmed.length > 80 || !/^[A-Za-z0-9_-]+$/u.test(trimmed)) {
    fieldErrors.push(
      buildFieldError(
        field,
        'invalid_field_value',
        `The ${field} field must be 1-80 characters and contain only letters, numbers, underscores, or hyphens.`
      )
    );
    return undefined;
  }

  return trimmed;
}

/**
 * Validate the UC-45 submission request payload.
 * @param {Record<string, unknown>} body
 */
export function validateSubmissionRequest(body = {}) {
  const fieldErrors = [];
  const submissionId = validateTrimmedString(body.submissionId, 'submissionId', fieldErrors);
  const submittedCanonicalPlayerId = validateOptionalCanonicalPlayerId(
    body.submittedCanonicalPlayerId,
    'submittedCanonicalPlayerId',
    fieldErrors
  );
  const submittedPlayerText = validateTrimmedString(
    body.submittedPlayerText,
    'submittedPlayerText',
    fieldErrors
  );
  const turnId = validateTrimmedString(body.turnId, 'turnId', fieldErrors);

  return {
    fieldErrors,
    input:
      fieldErrors.length === 0
        ? {
            submissionId,
            ...(submittedCanonicalPlayerId
              ? {
                  submittedCanonicalPlayerId
                }
              : {}),
            submittedPlayerText,
            turnId
          }
        : null,
    isValid: fieldErrors.length === 0
  };
}

/**
 * Validate submission-scoped path params.
 * @param {Record<string, unknown>} params
 */
export function validateSubmissionParams(params = {}) {
  const fieldErrors = [];
  const matchId = validateTrimmedString(params.matchId, 'matchId', fieldErrors);
  const submissionId = validateTrimmedString(params.submissionId, 'submissionId', fieldErrors);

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
