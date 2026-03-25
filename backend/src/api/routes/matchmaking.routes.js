/* Purpose: Register UC-41 concurrent-matchmaking routes on the API router. */
import express from 'express';

/**
 * Create the UC-41 matchmaking router.
 * @param {{
 *   operationalSummaryController: ReturnType<import('../../modules/matchmaking/controllers/operationalSummaryController.js').createOperationalSummaryController>,
 *   policyController: ReturnType<import('../../modules/matchmaking/controllers/policyController.js').createPolicyController>,
 *   requestController: ReturnType<import('../../modules/matchmaking/controllers/requestController.js').createRequestController>,
 *   retryController: ReturnType<import('../../modules/matchmaking/controllers/retryController.js').createRetryController>
 * }} options
 */
export function createMatchmakingRouter({
  operationalSummaryController,
  policyController,
  requestController,
  retryController
}) {
  const router = express.Router();

  router.post('/matchmaking/requests', (request, response) => {
    requestController.postRequest(request, response);
  });

  router.get('/matchmaking/requests/:requestId', (request, response) => {
    requestController.getRequestStatus(request, response);
  });

  router.post('/matchmaking/requests/:requestId/retry', (request, response) => {
    retryController.postRetry(request, response);
  });

  router.get('/matchmaking/policy-profile', (request, response) => {
    policyController.getPolicyProfile(request, response);
  });

  router.get('/matchmaking/operational-summary', (request, response) => {
    operationalSummaryController.getOperationalSummary(request, response);
  });

  return router;
}
