/* Purpose: Represent one operator-visible failure alert raised by the UC-38 refresh lifecycle. */

export const REFRESH_FAILURE_ALERT_TYPES = Object.freeze({
  FETCH_FAILURE: 'fetch_failure',
  INTEGRITY_FAILURE: 'integrity_failure'
});

export const REFRESH_FAILURE_ALERT_STATUSES = Object.freeze({
  ACKNOWLEDGED: 'acknowledged',
  OPEN: 'open',
  RESOLVED: 'resolved'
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
 * Create the stored representation of a refresh failure alert.
 * @param {{
 *   activeDatasetVersionAtAlert: string,
 *   alertId: string,
 *   alertStatus?: string,
 *   alertType: string,
 *   raisedAt: string,
 *   refreshRunId: string,
 *   summary: string
 * }} input
 */
export function createRefreshFailureAlert(input) {
  assertNonEmptyString(input.alertId, 'alertId');
  assertNonEmptyString(input.refreshRunId, 'refreshRunId');
  assertNonEmptyString(input.activeDatasetVersionAtAlert, 'activeDatasetVersionAtAlert');
  assertNonEmptyString(input.summary, 'summary');
  assertIsoTimestamp(input.raisedAt, 'raisedAt');

  if (!Object.values(REFRESH_FAILURE_ALERT_TYPES).includes(input.alertType)) {
    throw new TypeError('alertType must be a supported failure-alert type.');
  }

  const alertStatus = input.alertStatus ?? REFRESH_FAILURE_ALERT_STATUSES.OPEN;
  if (!Object.values(REFRESH_FAILURE_ALERT_STATUSES).includes(alertStatus)) {
    throw new TypeError('alertStatus must be a supported failure-alert status.');
  }

  return {
    activeDatasetVersionAtAlert: input.activeDatasetVersionAtAlert.trim(),
    alertId: input.alertId.trim(),
    alertStatus,
    alertType: input.alertType,
    raisedAt: input.raisedAt,
    refreshRunId: input.refreshRunId.trim(),
    summary: input.summary.trim()
  };
}

