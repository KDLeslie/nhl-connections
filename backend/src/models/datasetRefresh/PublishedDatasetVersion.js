/* Purpose: Represent one authoritative published dataset version available to gameplay validation. */

export const PUBLISHED_DATASET_STATUSES = Object.freeze({
  ACTIVE: 'active',
  LAST_KNOWN_GOOD: 'last_known_good',
  SUPERSEDED: 'superseded'
});

function assertIsoTimestamp(value, fieldName) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new TypeError(`${fieldName} must be an ISO timestamp string.`);
  }
}

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create the stored representation of a published dataset version.
 * @param {{
 *   datasetVersionId: string,
 *   publicationStatus?: string,
 *   publishedAt: string,
 *   publishedFromRefreshRunId: string,
 *   sourceCutoffAt: string,
 *   stalenessDeadlineAt: string
 * }} input
 */
export function createPublishedDatasetVersion(input) {
  assertNonEmptyString(input.datasetVersionId, 'datasetVersionId');
  assertNonEmptyString(input.publishedFromRefreshRunId, 'publishedFromRefreshRunId');
  assertIsoTimestamp(input.publishedAt, 'publishedAt');
  assertIsoTimestamp(input.sourceCutoffAt, 'sourceCutoffAt');
  assertIsoTimestamp(input.stalenessDeadlineAt, 'stalenessDeadlineAt');

  const publicationStatus =
    input.publicationStatus ?? PUBLISHED_DATASET_STATUSES.ACTIVE;
  if (!Object.values(PUBLISHED_DATASET_STATUSES).includes(publicationStatus)) {
    throw new TypeError('publicationStatus must be a supported publication state.');
  }

  if (Date.parse(input.stalenessDeadlineAt) < Date.parse(input.publishedAt)) {
    throw new TypeError('stalenessDeadlineAt must not be earlier than publishedAt.');
  }

  return {
    datasetVersionId: input.datasetVersionId.trim(),
    publicationStatus,
    publishedAt: input.publishedAt,
    publishedFromRefreshRunId: input.publishedFromRefreshRunId.trim(),
    sourceCutoffAt: input.sourceCutoffAt,
    stalenessDeadlineAt: input.stalenessDeadlineAt
  };
}

