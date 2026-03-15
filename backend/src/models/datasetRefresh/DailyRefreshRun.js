/* Purpose: Represent one UC-38 daily dataset refresh run and its recorded publication outcome. */

export const DAILY_REFRESH_TRIGGER_TYPES = Object.freeze({
  MANUAL_RECOVERY: 'manual_recovery',
  SCHEDULED_DAILY: 'scheduled_daily'
});

export const DAILY_REFRESH_RUN_STATUSES = Object.freeze({
  APPLYING_UPDATES: 'applying_updates',
  COMPLETED_NO_CHANGE: 'completed_no_change',
  FAILED_FETCH: 'failed_fetch',
  FAILED_INTEGRITY: 'failed_integrity',
  FETCHING: 'fetching',
  PUBLISHED: 'published',
  QUALITY_CHECKING: 'quality_checking',
  SCHEDULED: 'scheduled',
  VALIDATING: 'validating'
});

export const ACTIVE_DATASET_STATES = Object.freeze({
  LAST_KNOWN_GOOD: 'last_known_good',
  NEWLY_PUBLISHED: 'newly_published'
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
 * Create the stored representation of one refresh run.
 * @param {{
 *   activeDatasetStateAfterRun: string,
 *   activeDatasetVersionAfterRun: string,
 *   actualStartAt: string,
 *   completedAt?: string | null,
 *   failureReason?: string | null,
 *   publicationChanged?: boolean,
 *   publicationOutcomeReason?: string | null,
 *   refreshRunId: string,
 *   runStatus?: string,
 *   scheduledStartAt: string,
 *   sourceCutoffAt: string,
 *   triggerType: string
 * }} input
 */
export function createDailyRefreshRun(input) {
  assertNonEmptyString(input.refreshRunId, 'refreshRunId');
  assertIsoTimestamp(input.scheduledStartAt, 'scheduledStartAt');
  assertIsoTimestamp(input.actualStartAt, 'actualStartAt');
  assertIsoTimestamp(input.sourceCutoffAt, 'sourceCutoffAt');
  assertNonEmptyString(input.activeDatasetVersionAfterRun, 'activeDatasetVersionAfterRun');
  assertNullableIsoTimestamp(input.completedAt ?? null, 'completedAt');

  if (!Object.values(DAILY_REFRESH_TRIGGER_TYPES).includes(input.triggerType)) {
    throw new TypeError('triggerType must be a supported refresh trigger.');
  }

  const runStatus = input.runStatus ?? DAILY_REFRESH_RUN_STATUSES.SCHEDULED;
  if (!Object.values(DAILY_REFRESH_RUN_STATUSES).includes(runStatus)) {
    throw new TypeError('runStatus must be a supported refresh lifecycle state.');
  }

  const activeDatasetStateAfterRun =
    input.activeDatasetStateAfterRun ?? ACTIVE_DATASET_STATES.LAST_KNOWN_GOOD;
  if (!Object.values(ACTIVE_DATASET_STATES).includes(activeDatasetStateAfterRun)) {
    throw new TypeError('activeDatasetStateAfterRun must describe the active dataset state.');
  }

  const publicationChanged = input.publicationChanged ?? false;
  if (typeof publicationChanged !== 'boolean') {
    throw new TypeError('publicationChanged must be a boolean.');
  }

  if (
    runStatus === DAILY_REFRESH_RUN_STATUSES.COMPLETED_NO_CHANGE &&
    publicationChanged
  ) {
    throw new TypeError('completed_no_change runs cannot mark publicationChanged=true.');
  }

  const failureReason = input.failureReason ?? null;
  if (failureReason !== null) {
    assertNonEmptyString(failureReason, 'failureReason');
  }

  if (
    [
      DAILY_REFRESH_RUN_STATUSES.FAILED_FETCH,
      DAILY_REFRESH_RUN_STATUSES.FAILED_INTEGRITY
    ].includes(runStatus) &&
    failureReason === null
  ) {
    throw new TypeError('Failed refresh runs must include a failureReason.');
  }

  const publicationOutcomeReason = input.publicationOutcomeReason ?? null;
  if (publicationOutcomeReason !== null) {
    assertNonEmptyString(publicationOutcomeReason, 'publicationOutcomeReason');
  }

  return {
    activeDatasetStateAfterRun,
    activeDatasetVersionAfterRun: input.activeDatasetVersionAfterRun.trim(),
    actualStartAt: input.actualStartAt,
    completedAt: input.completedAt ?? null,
    failureReason,
    publicationChanged,
    publicationOutcomeReason,
    refreshRunId: input.refreshRunId.trim(),
    runStatus,
    scheduledStartAt: input.scheduledStartAt,
    sourceCutoffAt: input.sourceCutoffAt,
    triggerType: input.triggerType
  };
}

