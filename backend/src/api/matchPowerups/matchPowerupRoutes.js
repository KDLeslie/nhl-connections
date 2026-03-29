/* Purpose: Register UC-13/UC-14 participant-scoped in-match powerup list, inventory, activation, and resync API routes. */
import express from 'express';

/**
 * Create UC-13 in-match powerup API routes.
 * @param {{
 *   matchPowerupController: ReturnType<import('./matchPowerupController.js').createMatchPowerupController>,
 *   matchPowerupRequireParticipant: import('express').RequestHandler
 * }} options
 */
export function createMatchPowerupRoutes({
  matchPowerupController,
  matchPowerupRequireParticipant
}) {
  const router = express.Router();

  router.get(
    '/matches/:matchId/powerups',
    matchPowerupRequireParticipant,
    (request, response, next) => {
      matchPowerupController.getPowerups(request, response, next);
    }
  );

  router.get(
    '/matches/:matchId/powerups/inventory',
    matchPowerupRequireParticipant,
    (request, response, next) => {
      matchPowerupController.getPowerupInventory(request, response, next);
    }
  );

  router.post(
    '/matches/:matchId/powerups/activations',
    matchPowerupRequireParticipant,
    (request, response, next) => {
      matchPowerupController.activatePowerup(request, response, next);
    }
  );

  router.post(
    '/matches/:matchId/powerups/resync',
    matchPowerupRequireParticipant,
    (request, response, next) => {
      matchPowerupController.resyncPowerups(request, response, next);
    }
  );

  return router;
}
