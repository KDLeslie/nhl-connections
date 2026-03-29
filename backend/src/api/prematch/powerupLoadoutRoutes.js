/* Purpose: Register UC-12 pre-match powerup selection and loadout save HTTP routes. */
import express from 'express';

/**
 * Create the UC-12 pre-match powerup router.
 * @param {{
 *   prematchPowerupLoadoutController: ReturnType<import('./powerupLoadoutController.js').createPrematchPowerupLoadoutController>,
 *   requireMatchParticipant: import('express').RequestHandler
 * }} options
 */
export function createPrematchPowerupLoadoutRouter({
  prematchPowerupLoadoutController,
  requireMatchParticipant
}) {
  const router = express.Router();

  router.get(
    '/matches/:matchId/pre-match/powerups',
    requireMatchParticipant,
    (request, response, next) => {
      prematchPowerupLoadoutController.getSelectionState(request, response, next);
    }
  );

  router.put(
    '/matches/:matchId/pre-match/powerups/loadout',
    requireMatchParticipant,
    (request, response, next) => {
      prematchPowerupLoadoutController.putLoadout(request, response, next);
    }
  );

  return router;
}
