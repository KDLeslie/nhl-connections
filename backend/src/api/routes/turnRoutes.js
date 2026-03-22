/* Purpose: Wire UC-06 turn submission and ambiguity-resolution HTTP routes. */
import express from 'express';

/**
 * Create the turn routes mounted under `/api/matches`.
 * @param {{
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   turnSubmissionController: ReturnType<import('../controllers/turnSubmissionController.js').createTurnSubmissionController>
 * }} options
 */
export function createTurnRoutes({
  matchSubmissionAuthGuard,
  turnDisambiguateController,
  turnSubmissionController
}) {
  const router = express.Router();

  router.post(
    '/:matchId/submissions',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    turnSubmissionController.submit
  );
  router.post(
    '/:matchId/submissions/:submissionId/resolve-ambiguity',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    turnDisambiguateController.submitResolution
  );

  return router;
}
