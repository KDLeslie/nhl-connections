/* Purpose: Wire UC-06 and UC-07 turn submission routes for validation and unlimited guesses. */
import express from 'express';

/**
 * Create the turn routes mounted under `/api/matches`.
 * @param {{
 *   requireSession: ReturnType<import('../middleware/requireSession.js').createRequireSession>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   sessionAuth: ReturnType<import('../middleware/sessionAuth.js').createSessionAuth>,
 *   uc44SignalAccessGuard: ReturnType<import('../middleware/uc44SignalAccessGuard.js').createUc44SignalAccessGuard>,
 *   uc44SubmissionAuthGuard: ReturnType<import('../middleware/uc44SubmissionAuthGuard.js').createUc44SubmissionAuthGuard>,
 *   operationalSignalsController: ReturnType<import('../operationalSignalsController.js').createOperationalSignalsController>,
 *   submissionCancelController: ReturnType<import('../submissions/cancelSubmission.js').createCancelSubmission>,
 *   submissionPostController: ReturnType<import('../submissions/postSubmission.js').createPostSubmission>,
 *   submissionDependencyEvaluationController: ReturnType<import('../submissions/getDependencyEvaluation.js').createGetDependencyEvaluation>,
 *   submissionRetryController: ReturnType<import('../submissionRetryController.js').createSubmissionRetryController>,
 *   turnGuessesController: ReturnType<import('../controllers/turnGuessesController.js').createTurnGuessesController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>
 * }} options
 */
export function createTurnRoutes({
  requireSession,
  matchSubmissionAuthGuard,
  sessionAuth,
  operationalSignalsController,
  submissionCancelController,
  submissionPostController,
  submissionDependencyEvaluationController,
  submissionRetryController,
  turnGuessesController,
  turnDisambiguateController,
  uc44SignalAccessGuard,
  uc44SubmissionAuthGuard
}) {
  const router = express.Router();

  router.post(
    '/:matchId/submissions',
    sessionAuth.requireParticipant(),
    submissionPostController.post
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
    sessionAuth.requireParticipant(),
    submissionCancelController.cancel
  );
  router.get(
    '/:matchId/submissions/:submissionId/dependency-evaluation',
    sessionAuth.requireParticipant({ allowAdmin: true }),
    submissionDependencyEvaluationController.get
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
