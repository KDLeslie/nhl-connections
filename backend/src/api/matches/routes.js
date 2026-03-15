/* Purpose: Wire the UC-35 submission and evidence endpoints into the backend match API. */
import express from 'express';

/**
 * Create the UC-35 match router.
 * @param {{
 *   evidenceReferenceController: ReturnType<import('./evidenceReferenceController.js').createEvidenceReferenceController>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   submissionsController: ReturnType<import('./submissionsController.js').createSubmissionsController>
 * }} options
 */
export function createMatchRouter({
  evidenceReferenceController,
  matchSubmissionAuthGuard,
  submissionsController
}) {
  const router = express.Router();

  router.post(
    '/:matchId/submissions',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    submissionsController.submit
  );
  router.get(
    '/:matchId/submissions/:submissionId/evidence-reference',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    evidenceReferenceController.get
  );

  return router;
}
