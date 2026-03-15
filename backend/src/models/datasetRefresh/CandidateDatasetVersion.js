/* Purpose: Represent a non-authoritative candidate dataset assembled for UC-38 refresh validation. */

export const CANDIDATE_DATASET_VALIDATION_STATUSES = Object.freeze({
  FAILED_VALIDATION: 'failed_validation',
  PENDING: 'pending',
  VALIDATED: 'validated'
});

export const CANDIDATE_DATASET_INTEGRITY_STATUSES = Object.freeze({
  FAILED: 'failed',
  PASSED: 'passed',
  PENDING: 'pending'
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
 * Create the stored representation of a candidate dataset version.
 * @param {{
 *   appliedAt?: string | null,
 *   candidateVersionId: string,
 *   changeRecordCount: number,
 *   integrityStatus?: string,
 *   refreshRunId: string,
 *   sourceWindowEndAt: string,
 *   sourceWindowStartAt: string,
 *   validationStatus?: string
 * }} input
 */
export function createCandidateDatasetVersion(input) {
  assertNonEmptyString(input.candidateVersionId, 'candidateVersionId');
  assertNonEmptyString(input.refreshRunId, 'refreshRunId');
  assertIsoTimestamp(input.sourceWindowStartAt, 'sourceWindowStartAt');
  assertIsoTimestamp(input.sourceWindowEndAt, 'sourceWindowEndAt');
  assertNullableIsoTimestamp(input.appliedAt ?? null, 'appliedAt');

  if (
    !Number.isInteger(input.changeRecordCount) ||
    input.changeRecordCount < 0
  ) {
    throw new TypeError('changeRecordCount must be a non-negative integer.');
  }

  const validationStatus =
    input.validationStatus ?? CANDIDATE_DATASET_VALIDATION_STATUSES.PENDING;
  if (!Object.values(CANDIDATE_DATASET_VALIDATION_STATUSES).includes(validationStatus)) {
    throw new TypeError('validationStatus must be a supported candidate validation state.');
  }

  const integrityStatus =
    input.integrityStatus ?? CANDIDATE_DATASET_INTEGRITY_STATUSES.PENDING;
  if (!Object.values(CANDIDATE_DATASET_INTEGRITY_STATUSES).includes(integrityStatus)) {
    throw new TypeError('integrityStatus must be a supported candidate integrity state.');
  }

  if (Date.parse(input.sourceWindowEndAt) < Date.parse(input.sourceWindowStartAt)) {
    throw new TypeError('sourceWindowEndAt must be greater than or equal to sourceWindowStartAt.');
  }

  return {
    appliedAt: input.appliedAt ?? null,
    candidateVersionId: input.candidateVersionId.trim(),
    changeRecordCount: input.changeRecordCount,
    integrityStatus,
    refreshRunId: input.refreshRunId.trim(),
    sourceWindowEndAt: input.sourceWindowEndAt,
    sourceWindowStartAt: input.sourceWindowStartAt,
    validationStatus
  };
}

