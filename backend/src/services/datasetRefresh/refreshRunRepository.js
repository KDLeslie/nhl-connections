/* Purpose: Persist UC-38 refresh runs and failure alerts in SQLite with an in-memory fallback. */

import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import {
  DAILY_REFRESH_RUN_STATUSES,
  createDailyRefreshRun,
  createRefreshFailureAlert,
  REFRESH_FAILURE_ALERT_STATUSES
} from '../../models/datasetRefresh/index.js';

const IN_PROGRESS_RUN_STATUSES = Object.freeze([
  DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
  DAILY_REFRESH_RUN_STATUSES.FETCHING,
  DAILY_REFRESH_RUN_STATUSES.VALIDATING,
  DAILY_REFRESH_RUN_STATUSES.APPLYING_UPDATES,
  DAILY_REFRESH_RUN_STATUSES.QUALITY_CHECKING
]);

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

function mapRunRowToRecord(row) {
  if (!row) {
    return null;
  }

  return createDailyRefreshRun({
    activeDatasetStateAfterRun: row.active_dataset_state_after_run,
    activeDatasetVersionAfterRun: row.active_dataset_version_after_run,
    actualStartAt: row.actual_start_at,
    completedAt: row.completed_at,
    failureReason: row.failure_reason,
    publicationChanged: row.publication_changed === 1,
    publicationOutcomeReason: row.publication_outcome_reason,
    refreshRunId: row.refresh_run_id,
    runStatus: row.run_status,
    scheduledStartAt: row.scheduled_start_at,
    sourceCutoffAt: row.source_cutoff_at,
    triggerType: row.trigger_type
  });
}

function mapAlertRowToRecord(row) {
  if (!row) {
    return null;
  }

  return createRefreshFailureAlert({
    activeDatasetVersionAtAlert: row.active_dataset_version_at_alert,
    alertId: row.alert_id,
    alertStatus: row.alert_status,
    alertType: row.alert_type,
    raisedAt: row.raised_at,
    refreshRunId: row.refresh_run_id,
    summary: row.summary
  });
}

function isUniqueConstraintError(error) {
  return (
    error instanceof Error &&
    typeof error.message === 'string' &&
    error.message.includes('UNIQUE constraint failed')
  );
}

function createSqliteBackedRefreshRunRepository({ db }) {
  const inProgressPlaceholders = IN_PROGRESS_RUN_STATUSES.map(() => '?').join(', ');

  function getRefreshRunOrThrow(refreshRunId) {
    const refreshRun = mapRunRowToRecord(
      db
        .prepare(`
          SELECT
            refresh_run_id,
            active_dataset_state_after_run,
            active_dataset_version_after_run,
            actual_start_at,
            completed_at,
            failure_reason,
            publication_changed,
            publication_outcome_reason,
            run_status,
            scheduled_start_at,
            source_cutoff_at,
            trigger_type
          FROM dataset_refresh_runs
          WHERE refresh_run_id = ?
        `)
        .get(refreshRunId)
    );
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
      db.prepare(`
        INSERT INTO dataset_refresh_alerts (
          alert_id,
          active_dataset_version_at_alert,
          alert_status,
          alert_type,
          raised_at,
          refresh_run_id,
          summary
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        alert.alertId,
        alert.activeDatasetVersionAtAlert,
        alert.alertStatus,
        alert.alertType,
        alert.raisedAt,
        alert.refreshRunId,
        alert.summary
      );
      return cloneRecord(alert);
    },
    createRun(input) {
      const refreshRun = createDailyRefreshRun(input);
      try {
        db.prepare(`
          INSERT INTO dataset_refresh_runs (
            refresh_run_id,
            active_dataset_state_after_run,
            active_dataset_version_after_run,
            actual_start_at,
            completed_at,
            failure_reason,
            publication_changed,
            publication_outcome_reason,
            run_status,
            scheduled_start_at,
            source_cutoff_at,
            trigger_type
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          refreshRun.refreshRunId,
          refreshRun.activeDatasetStateAfterRun,
          refreshRun.activeDatasetVersionAfterRun,
          refreshRun.actualStartAt,
          refreshRun.completedAt,
          refreshRun.failureReason,
          refreshRun.publicationChanged ? 1 : 0,
          refreshRun.publicationOutcomeReason,
          refreshRun.runStatus,
          refreshRun.scheduledStartAt,
          refreshRun.sourceCutoffAt,
          refreshRun.triggerType
        );
      } catch (error) {
        if (
          isUniqueConstraintError(error) &&
          String(error.message).includes('dataset_refresh_runs.trigger_type') &&
          String(error.message).includes('dataset_refresh_runs.scheduled_start_at')
        ) {
          throw new ApiError({
            errorCode: 'dataset_refresh_slot_already_started',
            message: `A scheduled dataset refresh already exists for slot ${refreshRun.scheduledStartAt}.`,
            status: 409
          });
        }

        throw error;
      }
      return cloneRecord(refreshRun);
    },
    findAlertByRunId(refreshRunId) {
      return cloneRecord(
        mapAlertRowToRecord(
          db
            .prepare(`
              SELECT
                alert_id,
                active_dataset_version_at_alert,
                alert_status,
                alert_type,
                raised_at,
                refresh_run_id,
                summary
              FROM dataset_refresh_alerts
              WHERE refresh_run_id = ?
              ORDER BY raised_at DESC
              LIMIT 1
            `)
            .get(refreshRunId)
        )
      );
    },
    findInProgressRun() {
      return cloneRecord(
        mapRunRowToRecord(
          db
            .prepare(`
              SELECT
                refresh_run_id,
                active_dataset_state_after_run,
                active_dataset_version_after_run,
                actual_start_at,
                completed_at,
                failure_reason,
                publication_changed,
                publication_outcome_reason,
                run_status,
                scheduled_start_at,
                source_cutoff_at,
                trigger_type
              FROM dataset_refresh_runs
              WHERE run_status IN (${inProgressPlaceholders})
              ORDER BY actual_start_at ASC
              LIMIT 1
            `)
            .get(...IN_PROGRESS_RUN_STATUSES)
        )
      );
    },
    getRun(refreshRunId) {
      return cloneRecord(getRefreshRunOrThrow(refreshRunId));
    },
    hasOpenAlertForRunId(refreshRunId) {
      const { openAlertCount } = db
        .prepare(`
          SELECT COUNT(*) AS openAlertCount
          FROM dataset_refresh_alerts
          WHERE refresh_run_id = ?
            AND alert_status != ?
        `)
        .get(refreshRunId, REFRESH_FAILURE_ALERT_STATUSES.RESOLVED);
      return openAlertCount > 0;
    },
    listAlerts() {
      return db
        .prepare(`
          SELECT
            alert_id,
            active_dataset_version_at_alert,
            alert_status,
            alert_type,
            raised_at,
            refresh_run_id,
            summary
          FROM dataset_refresh_alerts
          ORDER BY raised_at ASC
        `)
        .all()
        .map(mapAlertRowToRecord)
        .map(cloneRecord);
    },
    listRuns() {
      return db
        .prepare(`
          SELECT
            refresh_run_id,
            active_dataset_state_after_run,
            active_dataset_version_after_run,
            actual_start_at,
            completed_at,
            failure_reason,
            publication_changed,
            publication_outcome_reason,
            run_status,
            scheduled_start_at,
            source_cutoff_at,
            trigger_type
          FROM dataset_refresh_runs
          ORDER BY actual_start_at ASC
        `)
        .all()
        .map(mapRunRowToRecord)
        .map(cloneRecord);
    },
    resolveAllOpenAlerts() {
      db.prepare(`
        UPDATE dataset_refresh_alerts
        SET alert_status = ?
        WHERE alert_status = ?
      `).run(REFRESH_FAILURE_ALERT_STATUSES.RESOLVED, REFRESH_FAILURE_ALERT_STATUSES.OPEN);
    },
    updateRun(refreshRunId, changes) {
      const updated = createDailyRefreshRun({
        ...getRefreshRunOrThrow(refreshRunId),
        ...changes,
        refreshRunId
      });
      db.prepare(`
        UPDATE dataset_refresh_runs
        SET
          active_dataset_state_after_run = ?,
          active_dataset_version_after_run = ?,
          actual_start_at = ?,
          completed_at = ?,
          failure_reason = ?,
          publication_changed = ?,
          publication_outcome_reason = ?,
          run_status = ?,
          scheduled_start_at = ?,
          source_cutoff_at = ?,
          trigger_type = ?
        WHERE refresh_run_id = ?
      `).run(
        updated.activeDatasetStateAfterRun,
        updated.activeDatasetVersionAfterRun,
        updated.actualStartAt,
        updated.completedAt,
        updated.failureReason,
        updated.publicationChanged ? 1 : 0,
        updated.publicationOutcomeReason,
        updated.runStatus,
        updated.scheduledStartAt,
        updated.sourceCutoffAt,
        updated.triggerType,
        refreshRunId
      );
      return cloneRecord(updated);
    }
  };
}

function createInMemoryRefreshRunRepository() {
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
    findInProgressRun() {
      const run = Array.from(refreshRuns.values()).find((candidate) =>
        IN_PROGRESS_RUN_STATUSES.includes(candidate.runStatus)
      );
      return cloneRecord(run ?? null);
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

/**
 * Create the refresh-run repository abstraction.
 * @param {{ db?: import('better-sqlite3').Database }} [options]
 */
export function createRefreshRunRepository(options = {}) {
  if (options.db) {
    return createSqliteBackedRefreshRunRepository(options);
  }

  return createInMemoryRefreshRunRepository();
}
