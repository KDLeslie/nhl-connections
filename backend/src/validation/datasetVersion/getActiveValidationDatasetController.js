/* Purpose: Expose the UC-38 internal active-dataset selection contract for authoritative validation callers. */

import express from 'express';
import { ApiError } from '../../api/error-handler.js';
import { assertInternalDatasetCaller } from './internalCallerAuthorization.js';

function validateQuery(query) {
  const requestContext = query.requestContext;
  const matchId =
    typeof query.matchId === 'string' && query.matchId.trim().length > 0
      ? query.matchId.trim()
      : null;

  if (requestContext !== 'new_match' && requestContext !== 'active_match') {
    throw new ApiError({
      errorCode: 'invalid_dataset_request_context',
      message: 'requestContext must be new_match or active_match.',
      status: 400
    });
  }

  if (requestContext === 'active_match' && matchId === null) {
    throw new ApiError({
      errorCode: 'missing_match_id',
      message: 'matchId is required when requestContext=active_match.',
      status: 400
    });
  }

  return {
    matchId,
    requestContext
  };
}

/**
 * Create the active-dataset router.
 * @param {{
 *   getActiveValidationDatasetService: ReturnType<import('./getActiveValidationDatasetService.js').createGetActiveValidationDatasetService>,
 *   refreshResponseMapper: ReturnType<import('../../api/admin/datasetRefresh/refreshResponseMapper.js').createRefreshResponseMapper>
 * }} options
 */
export function createActiveValidationDatasetRouter({
  getActiveValidationDatasetService,
  refreshResponseMapper
}) {
  const router = express.Router();

  router.get('/active-dataset', (request, response, next) => {
    try {
      assertInternalDatasetCaller(request);
      const input = validateQuery(request.query);
      const selection = getActiveValidationDatasetService.getActiveDataset(input);
      response.status(200).json(refreshResponseMapper.mapActiveDatasetSelection(selection));
    } catch (error) {
      next(error);
    }
  });

  return router;
}

