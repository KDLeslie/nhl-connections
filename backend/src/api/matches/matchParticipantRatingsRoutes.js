/* Purpose: Mount the UC-027 participant-rating endpoint within the existing match API surface. */
import express from 'express';

/**
 * Create the match participant-ratings router.
 * @param {{
 *   matchParticipantRatingsController: ReturnType<import('./matchParticipantRatingsController.js').createMatchParticipantRatingsController>
 * }} options
 */
export function createMatchParticipantRatingsRoutes({ matchParticipantRatingsController }) {
  const router = express.Router();

  router.get('/:matchId/participants/ratings', matchParticipantRatingsController.get);

  return router;
}
