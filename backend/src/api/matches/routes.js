/* Purpose: Wire the UC-35 submission and evidence endpoints into the backend match API. */
import express from 'express';

/**
 * Create the UC-35 match router.
 * @param {{
 *   connectionMetadataContextsApi: ReturnType<import('../connectionMetadataContextsApi.js').createConnectionMetadataContextsApi>,
 *   connectionMetadataHistoryApi: ReturnType<import('../connectionMetadataHistoryApi.js').createConnectionMetadataHistoryApi>,
 *   evidenceReferenceController: ReturnType<import('./evidenceReferenceController.js').createEvidenceReferenceController>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   submissionsController: ReturnType<import('./submissionsController.js').createSubmissionsController>
 * }} options
 */
export function createMatchRouter({
  connectionMetadataContextsApi,
  connectionMetadataHistoryApi,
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
  router.get(
    '/:matchId/submissions/:submissionId/connection-contexts',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    connectionMetadataContextsApi.get
  );
  router.get(
    '/:matchId/history/:submissionId/connection-metadata',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    connectionMetadataHistoryApi.get
  );

  return router;
}
