/* Purpose: Persist UC-38 refresh runs and failure alerts in an in-memory operational repository. */

import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import {
  createDailyRefreshRun,
  createRefreshFailureAlert,
  REFRESH_FAILURE_ALERT_STATUSES
} from '../../models/datasetRefresh/index.js';

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

/**
 * Create the refresh-run repository abstraction.
 */
export function createRefreshRunRepository() {
  const refreshRuns = new Map();
  const refreshAlerts = new Map();

  function getRefreshRunOrThrow(refreshRunId) {
    const refreshRun = refreshRuns.get(refreshRunId);
    if (!refreshRun) {
      throw new ApiError({
        errorCode: 'dataset_refresh_run_not_found',
        message: `No dataset refresh run exists for ${refreshRunId}.`,
        status: 404
      });
    }

    return refreshRun;
  }

  return {
    createAlert(input) {
      const alert = createRefreshFailureAlert({
        alertId: input.alertId ?? randomUUID(),
        ...input
      });
      refreshAlerts.set(alert.alertId, alert);
      return cloneRecord(alert);
    },
    createRun(input) {
      const refreshRun = createDailyRefreshRun(input);
      refreshRuns.set(refreshRun.refreshRunId, refreshRun);
      return cloneRecord(refreshRun);
    },
    findAlertByRunId(refreshRunId) {
      const alert = Array.from(refreshAlerts.values()).find(
        (candidate) => candidate.refreshRunId === refreshRunId
      );
      return cloneRecord(alert ?? null);
    },
    getRun(refreshRunId) {
      return cloneRecord(getRefreshRunOrThrow(refreshRunId));
    },
    hasOpenAlertForRunId(refreshRunId) {
      return Array.from(refreshAlerts.values()).some(
        (alert) =>
          alert.refreshRunId === refreshRunId &&
          alert.alertStatus !== REFRESH_FAILURE_ALERT_STATUSES.RESOLVED
      );
    },
    listAlerts() {
      return Array.from(refreshAlerts.values()).map(cloneRecord);
    },
    listRuns() {
      return Array.from(refreshRuns.values()).map(cloneRecord);
    },
    resolveAllOpenAlerts() {
      refreshAlerts.forEach((alert, alertId) => {
        if (alert.alertStatus === REFRESH_FAILURE_ALERT_STATUSES.OPEN) {
          refreshAlerts.set(alertId, {
            ...alert,
            alertStatus: REFRESH_FAILURE_ALERT_STATUSES.RESOLVED
          });
        }
      });
    },
    updateRun(refreshRunId, changes) {
      const updated = createDailyRefreshRun({
        ...getRefreshRunOrThrow(refreshRunId),
        ...changes,
        refreshRunId
      });
      refreshRuns.set(refreshRunId, updated);
      return cloneRecord(updated);
    }
  };
}

