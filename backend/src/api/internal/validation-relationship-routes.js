/* Purpose: Expose the internal UC-37 validation-safe player relationship query. */
import express from 'express';
import { ApiError } from '../error-handler.js';
import { ROLES } from '../../security/roles.js';

function assertBackendServiceCaller(request) {
  if (request.headers['x-player-role'] !== ROLES.BACKEND_SERVICE) {
    throw new ApiError({
      errorCode: 'validation_relationship_forbidden',
      message: 'Only backend_service callers may query validation player relationships.',
      status: 403
    });
  }
}

/**
 * Create the validation-relationship router.
 * @param {{
 *   graphMaintenanceRequestValidator: ReturnType<import('../../services/graph-maintenance-request-validator.js').createGraphMaintenanceRequestValidator>,
 *   playerRelationshipQueryService: ReturnType<import('../../validation/player-relationship-query-service.js').createPlayerRelationshipQueryService>
 * }} options
 */
export function createValidationRelationshipRouter({
  graphMaintenanceRequestValidator,
  playerRelationshipQueryService
}) {
  const router = express.Router();

  router.get('/player-relationships', async (request, response, next) => {
    try {
      assertBackendServiceCaller(request);
      const query = graphMaintenanceRequestValidator.validateRelationshipQuery(request.query);
      await playerRelationshipQueryService.waitForRepository();
      response.status(200).json(playerRelationshipQueryService.queryRelationship(query));
    } catch (error) {
      next(error);
    }
  });

  return router;
}
