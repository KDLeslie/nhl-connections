/* Purpose: Register UC-05 join-match routes under the shared /api namespace. */
import express from 'express';

/**
 * Create the join-match route module.
 * @param {{
 *   joinMatchController: ReturnType<import('../controllers/joinMatchController.js').createJoinMatchController>,
 *   sessionAuthMiddleware: ReturnType<import('../../middleware/sessionAuth.js').createSessionAuthMiddleware>
 * }} options
 */
export function createJoinMatchRouter({
  joinMatchController,
  sessionAuthMiddleware
}) {
  const router = express.Router();
  router.post(
    '/matches/join',
    sessionAuthMiddleware.requireSession(),
    (request, response) => joinMatchController.join(request, response)
  );
  return router;
}
