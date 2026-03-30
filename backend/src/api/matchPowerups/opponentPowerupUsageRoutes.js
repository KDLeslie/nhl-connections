/* Purpose: Register UC-16 opponent usage reconnect-summary and non-live review-record routes. */

import express from 'express';

/**
 * Create UC-16 opponent usage routes.
 * @param {{
 *   opponentPowerupUsageController: ReturnType<import('./opponentPowerupUsageController.js').createOpponentPowerupUsageController>,
 *   requireOpponentUsageAccess: (options?: { allowAdminReview?: boolean }) => import('express').RequestHandler
 * }} options
 */
export function createOpponentPowerupUsageRoutes({
  opponentPowerupUsageController,
  requireOpponentUsageAccess
}) {
  const router = express.Router();

  router.get(
    '/matches/:matchId/opponent-usage/review-records',
    requireOpponentUsageAccess({ allowAdminReview: true }),
    (request, response, next) => {
      opponentPowerupUsageController.getReviewRecords(request, response, next);
    }
  );

  router.get(
    '/matches/:matchId/opponent-usage/reconnect-summary',
    requireOpponentUsageAccess(),
    (request, response, next) => {
      opponentPowerupUsageController.getReconnectSummary(request, response, next);
    }
  );

  return router;
}
