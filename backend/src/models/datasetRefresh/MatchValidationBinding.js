/* Purpose: Represent one active-match binding to a stable dataset version during refresh overlap. */

export const MATCH_VALIDATION_BINDING_STATUSES = Object.freeze({
  ACTIVE: 'active',
  RELEASED: 'released'
});

function assertIsoTimestamp(value, fieldName) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new TypeError(`${fieldName} must be an ISO timestamp string.`);
  }
}

function assertNullableIsoTimestamp(value, fieldName) {
  if (value !== null) {
    assertIsoTimestamp(value, fieldName);
  }
}

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create the stored representation of a match-validation binding.
 * @param {{
 *   bindingStatus?: string,
 *   boundAt: string,
 *   datasetVersionId: string,
 *   matchId: string,
 *   matchValidationBindingId: string,
 *   releasedAt?: string | null
 * }} input
 */
export function createMatchValidationBinding(input) {
  assertNonEmptyString(input.matchValidationBindingId, 'matchValidationBindingId');
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.datasetVersionId, 'datasetVersionId');
  assertIsoTimestamp(input.boundAt, 'boundAt');
  assertNullableIsoTimestamp(input.releasedAt ?? null, 'releasedAt');

  const bindingStatus =
    input.bindingStatus ?? MATCH_VALIDATION_BINDING_STATUSES.ACTIVE;
  if (!Object.values(MATCH_VALIDATION_BINDING_STATUSES).includes(bindingStatus)) {
    throw new TypeError('bindingStatus must be a supported match-binding state.');
  }

  if (
    bindingStatus === MATCH_VALIDATION_BINDING_STATUSES.RELEASED &&
    input.releasedAt == null
  ) {
    throw new TypeError('Released bindings must include releasedAt.');
  }

  return {
    bindingStatus,
    boundAt: input.boundAt,
    datasetVersionId: input.datasetVersionId.trim(),
    matchId: input.matchId.trim(),
    matchValidationBindingId: input.matchValidationBindingId.trim(),
    releasedAt: input.releasedAt ?? null
  };
}

