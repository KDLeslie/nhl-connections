/* Purpose: Register UC-28 ranked matchmaking request routes on the API router. */
import express from 'express';

/**
 * Create ranked matchmaking router.
 * @param {{
 *   rankedMatchmakingController: ReturnType<import('./rankedMatchmakingController.js').createRankedMatchmakingController>
 * }} options
 */
export function createRankedMatchmakingRouter({ rankedMatchmakingController }) {
  const router = express.Router();

  router.post('/matchmaking/ranked/requests', (request, response, next) => {
    rankedMatchmakingController.postRequest(request, response, next);
  });

  router.get('/matchmaking/ranked/requests/:requestId', (request, response, next) => {
    rankedMatchmakingController.getRequestStatus(request, response, next);
  });

  router.delete('/matchmaking/ranked/requests/:requestId', (request, response, next) => {
    rankedMatchmakingController.deleteRequest(request, response, next);
  });

  return router;
}
