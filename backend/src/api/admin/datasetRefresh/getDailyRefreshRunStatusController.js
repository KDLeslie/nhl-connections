/* Purpose: Return UC-38 refresh-run status plus active dataset and alert visibility details. */

import { assertRefreshPrivilegedCaller } from './refreshAuthorization.js';

/**
 * Create the refresh-status handler.
 * @param {{
 *   datasetPublicationService: ReturnType<import('../../../services/datasetRefresh/datasetPublicationService.js').createDatasetPublicationService>,
 *   datasetRefreshMetricsService: ReturnType<import('../../../services/datasetRefresh/datasetRefreshMetricsService.js').createDatasetRefreshMetricsService>,
 *   refreshErrorMapper: ReturnType<import('./refreshErrorMapper.js').createRefreshErrorMapper>,
 *   refreshResponseMapper: ReturnType<import('./refreshResponseMapper.js').createRefreshResponseMapper>,
 *   refreshRunAuditService: ReturnType<import('../../../services/datasetRefresh/refreshRunAuditService.js').createRefreshRunAuditService>
 * }} options
 */
export function createGetDailyRefreshRunStatusHandler({
  datasetPublicationService,
  datasetRefreshMetricsService,
  refreshErrorMapper,
  refreshResponseMapper,
  refreshRunAuditService
}) {
  return function getDailyRefreshRunStatusHandler(request, response, next) {
    try {
      assertRefreshPrivilegedCaller(request);
      const refreshRunId = request.params.refreshRunId;

      if (typeof refreshRunId !== 'string' || refreshRunId.trim().length === 0) {
        throw refreshErrorMapper.validationError(
          [refreshErrorMapper.buildFieldError('refreshRunId', 'missing_required_field', 'refreshRunId is required.')],
          'The dataset refresh status request is invalid.'
        );
      }

      const refreshRun = refreshRunAuditService.getRun(refreshRunId.trim());
      const activeDataset = datasetPublicationService.getActiveDataset();
      const metrics = datasetRefreshMetricsService.evaluate({
        activeDataset,
        refreshRun
      });

      response.status(200).json(refreshResponseMapper.mapRunStatus({
        activeDataset,
        alertRaised: refreshRunAuditService.hasOpenAlert(refreshRunId.trim()),
        metrics,
        refreshRun
      }));
    } catch (error) {
      next(refreshErrorMapper.toApiError(error));
    }
  };
}

