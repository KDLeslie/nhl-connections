/* Purpose: Wire UC-06 and UC-07 turn submission routes for validation and unlimited guesses. */
import express from 'express';

/**
 * Create the turn routes mounted under `/api/matches`.
 * @param {{
 *   requireSession: ReturnType<import('../middleware/requireSession.js').createRequireSession>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   uc44SignalAccessGuard: ReturnType<import('../middleware/uc44SignalAccessGuard.js').createUc44SignalAccessGuard>,
 *   uc44SubmissionAuthGuard: ReturnType<import('../middleware/uc44SubmissionAuthGuard.js').createUc44SubmissionAuthGuard>,
 *   operationalSignalsController: ReturnType<import('../operationalSignalsController.js').createOperationalSignalsController>,
 *   submissionCancelController: ReturnType<import('../submissionCancelController.js').createSubmissionCancelController>,
 *   submissionRetryController: ReturnType<import('../submissionRetryController.js').createSubmissionRetryController>,
 *   turnGuessesController: ReturnType<import('../controllers/turnGuessesController.js').createTurnGuessesController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   turnSubmissionController: ReturnType<import('../controllers/turnSubmissionController.js').createTurnSubmissionController>
 * }} options
 */
export function createTurnRoutes({
  requireSession,
  matchSubmissionAuthGuard,
  operationalSignalsController,
  submissionCancelController,
  submissionRetryController,
  turnGuessesController,
  turnDisambiguateController,
  turnSubmissionController,
  uc44SignalAccessGuard,
  uc44SubmissionAuthGuard
}) {
  const router = express.Router();

  router.post(
    '/:matchId/submissions',
    uc44SubmissionAuthGuard.requireActiveParticipant(),
    turnSubmissionController.submit
  );
  router.post(
    '/:matchId/submissions/:submissionId/resolve-ambiguity',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    turnDisambiguateController.submitResolution
  );
  router.get(
    '/:matchId/submissions/:submissionId/retry-status',
    uc44SubmissionAuthGuard.requireActiveParticipant(),
    submissionRetryController.getStatus
  );
  router.post(
    '/:matchId/submissions/:submissionId/cancel',
    uc44SubmissionAuthGuard.requireActiveParticipant(),
    submissionCancelController.cancel
  );
  router.get(
    '/:matchId/submissions/:submissionId/operational-signals',
    uc44SubmissionAuthGuard.requireSignalViewer(),
    uc44SignalAccessGuard.requireSubmissionAccess(),
    operationalSignalsController.get
  );
  router.post(
    '/:matchId/turns/:turnId/guesses',
    requireSession.forTurnGuessSubmission(),
    turnGuessesController.submit
  );

  return router;
}
