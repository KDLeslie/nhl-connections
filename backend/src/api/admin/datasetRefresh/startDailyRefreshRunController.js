/* Purpose: Validate and accept UC-38 start-refresh requests for scheduled or manual recovery triggers. */

import { assertRefreshPrivilegedCaller } from './refreshAuthorization.js';

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Create the start-refresh handler.
 * @param {{
 *   refreshErrorMapper: ReturnType<import('./refreshErrorMapper.js').createRefreshErrorMapper>,
 *   refreshResponseMapper: ReturnType<import('./refreshResponseMapper.js').createRefreshResponseMapper>,
 *   refreshRunAuditService: ReturnType<import('../../../services/datasetRefresh/refreshRunAuditService.js').createRefreshRunAuditService>,
 *   scheduledDatasetRefreshJob: ReturnType<import('../../../jobs/datasetRefresh/runScheduledDatasetRefresh.js').createRunScheduledDatasetRefreshJob>
 * }} options
 */
export function createStartDailyRefreshRunHandler({
  refreshErrorMapper,
  refreshResponseMapper,
  refreshRunAuditService,
  scheduledDatasetRefreshJob
}) {
  return async function startDailyRefreshRunHandler(request, response, next) {
    try {
      assertRefreshPrivilegedCaller(request);
      const fieldErrors = [];

      if (!request.body || typeof request.body !== 'object') {
        throw refreshErrorMapper.validationError(
          [refreshErrorMapper.buildFieldError('body', 'invalid_request_body', 'The request body must be a JSON object.')],
          'The dataset refresh request is invalid.'
        );
      }

      if (request.body.triggerType !== 'scheduled' && request.body.triggerType !== 'manual_recovery') {
        fieldErrors.push(
          refreshErrorMapper.buildFieldError(
            'triggerType',
            'invalid_trigger_type',
            'triggerType must be scheduled or manual_recovery.'
          )
        );
      }

      if (!isNonEmptyString(request.body.scheduledStartAt)) {
        fieldErrors.push(
          refreshErrorMapper.buildFieldError(
            'scheduledStartAt',
            'missing_required_field',
            'scheduledStartAt is required.'
          )
        );
      }

      if (!isNonEmptyString(request.body.sourceCutoffAt)) {
        fieldErrors.push(
          refreshErrorMapper.buildFieldError(
            'sourceCutoffAt',
            'missing_required_field',
            'sourceCutoffAt is required.'
          )
        );
      }

      if (
        isNonEmptyString(request.body.scheduledStartAt) &&
        isNonEmptyString(request.body.sourceCutoffAt) &&
        request.body.scheduledStartAt.trim() !== request.body.sourceCutoffAt.trim()
      ) {
        fieldErrors.push(
          refreshErrorMapper.buildFieldError(
            'sourceCutoffAt',
            'cutoff_must_match_refresh_start',
            'sourceCutoffAt must equal the effective refresh start time.'
          )
        );
      }

      if (fieldErrors.length > 0) {
        throw refreshErrorMapper.validationError(
          fieldErrors,
          'The dataset refresh request is invalid.'
        );
      }

      const refreshRun = refreshRunAuditService.createRun({
        scheduledStartAt: request.body.scheduledStartAt.trim(),
        sourceCutoffAt: request.body.sourceCutoffAt.trim(),
        triggerType: request.body.triggerType
      });

      await scheduledDatasetRefreshJob.run(refreshRun.refreshRunId);

      response.status(202).json(refreshResponseMapper.mapAcceptedRun(refreshRun));
    } catch (error) {
      next(refreshErrorMapper.toApiError(error));
    }
  };
}

