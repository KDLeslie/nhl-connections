/* Purpose: Wire UC-06 and UC-07 turn submission routes for validation and unlimited guesses. */
import express from 'express';

/**
 * Create the turn routes mounted under `/api/matches`.
 * @param {{
 *   requireSession: ReturnType<import('../middleware/requireSession.js').createRequireSession>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   turnGuessesController: ReturnType<import('../controllers/turnGuessesController.js').createTurnGuessesController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   turnSubmissionController: ReturnType<import('../controllers/turnSubmissionController.js').createTurnSubmissionController>
 * }} options
 */
export function createTurnRoutes({
  requireSession,
  matchSubmissionAuthGuard,
  turnGuessesController,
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
  router.post(
    '/:matchId/turns/:turnId/guesses',
    requireSession.forTurnGuessSubmission(),
    turnGuessesController.submit
  );

  return router;
}
