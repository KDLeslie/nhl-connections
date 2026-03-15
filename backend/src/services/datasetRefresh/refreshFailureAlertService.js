/* Purpose: Create and resolve UC-38 failure alerts so operators can see fallback and remediation state. */

import { randomUUID } from 'node:crypto';

/**
 * Create the refresh-failure alert service.
 * @param {{
 *   clock: { now: () => Date },
 *   refreshRunRepository: ReturnType<import('./refreshRunRepository.js').createRefreshRunRepository>
 * }} options
 */
export function createRefreshFailureAlertService({ clock, refreshRunRepository }) {
  return {
    raiseAlert({ activeDatasetVersionAtAlert, alertType, refreshRunId, summary }) {
      return refreshRunRepository.createAlert({
        activeDatasetVersionAtAlert,
        alertId: randomUUID(),
        alertType,
        raisedAt: clock.now().toISOString(),
        refreshRunId,
        summary
      });
    },
    resolveOpenAlerts() {
      refreshRunRepository.resolveAllOpenAlerts();
    }
  };
}

