/* Purpose: Register UC-15 match powerup feedback history, reconnect-summary, and fallback-recovery routes. */

import express from 'express';

/**
 * Create UC-15 feedback routes.
 * @param {{
 *   powerupFeedbackController: ReturnType<import('./powerupFeedbackController.js').createPowerupFeedbackController>,
 *   requireMatchFeedbackAccess: (options?: { allowAdminReview?: boolean }) => import('express').RequestHandler
 * }} options
 */
export function createPowerupFeedbackRoutes({
  powerupFeedbackController,
  requireMatchFeedbackAccess
}) {
  const router = express.Router();

  router.get(
    '/matches/:matchId/feedback/history',
    requireMatchFeedbackAccess({ allowAdminReview: true }),
    (request, response, next) => {
      powerupFeedbackController.getFeedbackHistory(request, response, next);
    }
  );

  router.get(
    '/matches/:matchId/feedback/reconnect-summary',
    requireMatchFeedbackAccess(),
    (request, response, next) => {
      powerupFeedbackController.getReconnectSummary(request, response, next);
    }
  );

  router.post(
    '/matches/:matchId/feedback/:feedbackOutcomeId/recover',
    requireMatchFeedbackAccess(),
    (request, response, next) => {
      powerupFeedbackController.recoverFeedback(request, response, next);
    }
  );

  return router;
}
