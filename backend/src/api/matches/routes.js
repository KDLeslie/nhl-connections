/* Purpose: Wire the UC-35 submission and evidence endpoints into the backend match API. */
import express from 'express';
import { createTurnRoutes } from '../routes/turnRoutes.js';

/**
 * Create the UC-35 match router.
 * @param {{
 *   connectionExplanationHistoryApi: ReturnType<import('../connectionExplanationHistoryApi.js').createConnectionExplanationHistoryApi>,
 *   connectionExplanationSupportingRecordsApi: ReturnType<import('../connectionExplanationSupportingRecordsApi.js').createConnectionExplanationSupportingRecordsApi>,
 *   connectionMetadataContextsApi: ReturnType<import('../connectionMetadataContextsApi.js').createConnectionMetadataContextsApi>,
 *   connectionMetadataHistoryApi: ReturnType<import('../connectionMetadataHistoryApi.js').createConnectionMetadataHistoryApi>,
 *   evidenceReferenceController: ReturnType<import('./evidenceReferenceController.js').createEvidenceReferenceController>,
 *   matchPlayerSearchController: ReturnType<import('../controllers/matchPlayerSearchController.js').createMatchPlayerSearchController>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   matchTurnStateController: ReturnType<import('../controllers/matchTurnStateController.js').createMatchTurnStateController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   turnSubmissionController: ReturnType<import('../controllers/turnSubmissionController.js').createTurnSubmissionController>
 * }} options
 */
export function createMatchRouter({
  connectionExplanationHistoryApi,
  connectionExplanationSupportingRecordsApi,
  connectionMetadataContextsApi,
  connectionMetadataHistoryApi,
  evidenceReferenceController,
  matchPlayerSearchController,
  matchSubmissionAuthGuard,
  matchTurnStateController,
  turnDisambiguateController,
  turnSubmissionController
}) {
  const router = express.Router();

  router.use(createTurnRoutes({
    matchSubmissionAuthGuard,
    turnDisambiguateController,
    turnSubmissionController
  }));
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
    '/:matchId/submissions/:submissionId/connection-explanations/supporting-records',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    connectionExplanationSupportingRecordsApi.get
  );
  router.get(
    '/:matchId/history/:submissionId/connection-metadata',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    connectionMetadataHistoryApi.get
  );
  router.get(
    '/:matchId/history/:submissionId/connection-explanation',
    matchSubmissionAuthGuard.requireEvidenceViewer(),
    connectionExplanationHistoryApi.get
  );
  router.get(
    '/:matchId/turn-state',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    matchTurnStateController.get
  );
  router.get(
    '/:matchId/player-search',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    matchPlayerSearchController.get
  );

  return router;
}
