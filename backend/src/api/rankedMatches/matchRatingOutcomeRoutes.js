/* Purpose: Register UC-26 ranked match rating outcome endpoints. */
import express from 'express';

/**
 * Create the ranked match rating outcome router.
 * @param {{
 *   matchRatingOutcomeController: ReturnType<import('./matchRatingOutcomeController.js').createMatchRatingOutcomeController>
 * }} options
 */
export function createMatchRatingOutcomeRoutes({ matchRatingOutcomeController }) {
  const router = express.Router();

  router.post('/ranked-matches/:matchId/rating-outcomes/process', matchRatingOutcomeController.process);
  router.get('/ranked-matches/:matchId/rating-outcome', matchRatingOutcomeController.get);

  return router;
}
