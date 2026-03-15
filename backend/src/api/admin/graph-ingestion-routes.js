/* Purpose: Expose privileged UC-37 ingestion, status, and retry endpoints. */
import express from 'express';
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';

function assertPrivilegedCaller(request) {
  const role = request.headers['x-player-role'];
  if (role !== ROLES.ADMIN && role !== ROLES.BACKEND_SERVICE) {
    throw new ApiError({
      errorCode: 'graph_ingestion_forbidden',
      message: 'Only admin or backend_service callers may manage graph ingestion.',
      status: 403
    });
  }
}

/**
 * Create the graph-ingestion router.
 * @param {{
 *   graphIngestionService: ReturnType<import('../../services/graph-ingestion-service.js').createGraphIngestionService>,
 *   graphMaintenanceRequestValidator: ReturnType<import('../../services/graph-maintenance-request-validator.js').createGraphMaintenanceRequestValidator>,
 *   relationshipRecoveryJob: ReturnType<import('../../jobs/relationship-recovery-job.js').createRelationshipRecoveryJob>
 * }} options
 */
export function createGraphIngestionRouter({
  graphIngestionService,
  graphMaintenanceRequestValidator,
  relationshipRecoveryJob
}) {
  const router = express.Router();

  router.post('/batches', (request, response, next) => {
    try {
      assertPrivilegedCaller(request);
      const input = graphMaintenanceRequestValidator.validateBatchSubmission(request.body);
      response.status(202).json(graphIngestionService.submitBatch(input));
    } catch (error) {
      next(error);
    }
  });

  router.get('/batches/:batchId', (request, response, next) => {
    try {
      assertPrivilegedCaller(request);
      const batchId = graphMaintenanceRequestValidator.assertBatchId(request.params.batchId);
      response.status(200).json(graphIngestionService.getBatchStatus(batchId));
    } catch (error) {
      next(error);
    }
  });

  router.post('/batches/:batchId/retry-failures', (request, response, next) => {
    try {
      assertPrivilegedCaller(request);
      const retryRequest = graphMaintenanceRequestValidator.validateRetryRequest(
        request.params.batchId,
        request.body
      );
      response.status(202).json(relationshipRecoveryJob.runRetry(retryRequest));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
