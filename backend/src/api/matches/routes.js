/* Purpose: Wire match submission, UC-07 turn-guess, and evidence endpoints into the backend match API. */
import express from 'express';
import { createChainRoutes } from '../chainRoutes.js';
import { createMatchParticipantRatingsRoutes } from './matchParticipantRatingsRoutes.js';
import { createTimeoutRoutes } from '../timeoutRoutes.js';
import { createTurnRoutes } from '../routes/turnRoutes.js';

/**
 * Create the UC-35 match router.
 * @param {{
 *   chainResyncService: ReturnType<import('../../services/chain/chainResyncService.js').createChainResyncService>,
 *   connectionExplanationHistoryApi: ReturnType<import('../connectionExplanationHistoryApi.js').createConnectionExplanationHistoryApi>,
 *   connectionExplanationSupportingRecordsApi: ReturnType<import('../connectionExplanationSupportingRecordsApi.js').createConnectionExplanationSupportingRecordsApi>,
 *   connectionMetadataContextsApi: ReturnType<import('../connectionMetadataContextsApi.js').createConnectionMetadataContextsApi>,
 *   connectionMetadataHistoryApi: ReturnType<import('../connectionMetadataHistoryApi.js').createConnectionMetadataHistoryApi>,
 *   evidenceReferenceController: ReturnType<import('./evidenceReferenceController.js').createEvidenceReferenceController>,
 *   matchParticipantRatingsController: ReturnType<import('./matchParticipantRatingsController.js').createMatchParticipantRatingsController>,
 *   requireSession: ReturnType<import('../middleware/requireSession.js').createRequireSession>,
 *   matchPlayerSearchController: ReturnType<import('../controllers/matchPlayerSearchController.js').createMatchPlayerSearchController>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   matchTurnStateController: ReturnType<import('../controllers/matchTurnStateController.js').createMatchTurnStateController>,
 *   spectatorAccessGuard: ReturnType<import('../../auth/spectatorAccess.js').createSpectatorAccessGuard>,
 *   spectatorChainEvidenceController: ReturnType<import('../spectatorChainEvidence.js').createSpectatorChainEvidenceController>,
 *   spectatorChainHttpController: ReturnType<import('../spectatorChainHttp.js').createSpectatorChainHttpController>,
 *   spectatorTurnStateController: ReturnType<import('../controllers/spectatorTurnStateController.js').createSpectatorTurnStateController>,
 *   timeoutAuthz: ReturnType<import('../../middleware/timeoutAuthz.js').createTimeoutAuthz>,
 *   timeoutRealtimeService: ReturnType<import('../../services/timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService: ReturnType<import('../../services/timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   timerResyncService: ReturnType<import('../../services/timer/timerResyncService.js').createTimerResyncService>,
 *   turnGuessesController: ReturnType<import('../controllers/turnGuessesController.js').createTurnGuessesController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   turnSubmissionController: ReturnType<import('../controllers/turnSubmissionController.js').createTurnSubmissionController>
 * }} options
 */
export function createMatchRouter({
  chainResyncService,
  connectionExplanationHistoryApi,
  connectionExplanationSupportingRecordsApi,
  connectionMetadataContextsApi,
  connectionMetadataHistoryApi,
  evidenceReferenceController,
  matchParticipantRatingsController,
  requireSession,
  matchPlayerSearchController,
  matchSubmissionAuthGuard,
  matchTurnStateController,
  spectatorAccessGuard,
  spectatorChainEvidenceController,
  spectatorChainHttpController,
  spectatorTurnStateController,
  timeoutAuthz,
  timeoutRealtimeService,
  timeoutResolutionService,
  timerResyncService,
  turnGuessesController,
  turnDisambiguateController,
  turnSubmissionController
}) {
  const router = express.Router();

  router.use(createChainRoutes({
    chainResyncService,
    requireSession
  }));
  router.use(createTurnRoutes({
    requireSession,
    matchSubmissionAuthGuard,
    turnGuessesController,
    turnDisambiguateController,
    turnSubmissionController
  }));
  router.use(createMatchParticipantRatingsRoutes({
    matchParticipantRatingsController
  }));
  router.use(createTimeoutRoutes({
    timeoutAuthz,
    timeoutRealtimeService,
    timeoutResolutionService,
    timerResyncService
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
    '/:matchId/spectator/turn-state',
    spectatorAccessGuard.requireSpectator(),
    spectatorTurnStateController.get
  );
  router.get(
    '/:matchId/spectator/chain',
    spectatorAccessGuard.requireSpectator(),
    spectatorChainHttpController.get
  );
  router.get(
    '/:matchId/spectator/chain/links/:entryIndex/evidence',
    spectatorAccessGuard.requireSpectator(),
    spectatorChainEvidenceController.get
  );
  router.get(
    '/:matchId/turn-state',
    requireSession.forTurnStateRead(),
    matchTurnStateController.get
  );
  router.get(
    '/:matchId/player-search',
    matchSubmissionAuthGuard.requireActiveParticipant(),
    matchPlayerSearchController.get
  );

  return router;
}
