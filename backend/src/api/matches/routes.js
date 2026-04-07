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
 *   authoritativeAuthz: ReturnType<import('../middleware/authoritativeAuthz.js').createAuthoritativeAuthz>,
 *   authoritativeStateGuard: ReturnType<import('../middleware/authoritativeStateGuard.js').createAuthoritativeStateGuard>,
 *   connectionExplanationHistoryApi: ReturnType<import('../connectionExplanationHistoryApi.js').createConnectionExplanationHistoryApi>,
 *   connectionExplanationSupportingRecordsApi: ReturnType<import('../connectionExplanationSupportingRecordsApi.js').createConnectionExplanationSupportingRecordsApi>,
 *   connectionMetadataContextsApi: ReturnType<import('../connectionMetadataContextsApi.js').createConnectionMetadataContextsApi>,
 *   connectionMetadataHistoryApi: ReturnType<import('../connectionMetadataHistoryApi.js').createConnectionMetadataHistoryApi>,
 *   currentMatchController: ReturnType<import('../currentMatchController.js').createCurrentMatchController>,
 *   disconnectDiagnosticsController: ReturnType<import('../disconnectDiagnosticsController.js').createDisconnectDiagnosticsController>,
 *   evidenceReferenceController: ReturnType<import('./evidenceReferenceController.js').createEvidenceReferenceController>,
 *   getSuspiciousAuditFeedController: ReturnType<import('./getSuspiciousAuditFeed.js').createGetSuspiciousAuditFeedController>,
 *   getSuspiciousAuditSummaryController: ReturnType<import('./getSuspiciousAuditSummary.js').createGetSuspiciousAuditSummaryController>,
 *   getOperationalSignalsController: ReturnType<import('./getOperationalSignals.js').createGetOperationalSignalsController>,
 *   getReliabilitySummaryController: ReturnType<import('./getReliabilitySummary.js').createGetReliabilitySummaryController>,
 *   joinMatchSessionController: ReturnType<import('./joinMatchSession.js').createJoinMatchSessionController>,
 *   matchParticipantRatingsController: ReturnType<import('./matchParticipantRatingsController.js').createMatchParticipantRatingsController>,
 *   requireSession: ReturnType<import('../middleware/requireSession.js').createRequireSession>,
 *   sessionAuth: ReturnType<import('../middleware/sessionAuth.js').createSessionAuth>,
 *   matchSessionGuard: ReturnType<import('../middleware/matchSessionGuard.js').createMatchSessionGuard>,
 *   matchPlayerSearchController: ReturnType<import('../controllers/matchPlayerSearchController.js').createMatchPlayerSearchController>,
 *   postMatchActionController: ReturnType<import('./postMatchAction.js').createPostMatchActionController>,
 *   matchSubmissionAuthGuard: ReturnType<import('../middleware/matchSubmissionAuthGuard.js').createMatchSubmissionAuthGuard>,
 *   matchTurnStateController: ReturnType<import('../controllers/matchTurnStateController.js').createMatchTurnStateController>,
 *   operationalSignalsController: ReturnType<import('../operationalSignalsController.js').createOperationalSignalsController>,
 *   reconnectController: ReturnType<import('../reconnectController.js').createReconnectController>,
 *   spectatorAccessGuard: ReturnType<import('../../auth/spectatorAccess.js').createSpectatorAccessGuard>,
  *   spectatorChainEvidenceController: ReturnType<import('../spectatorChainEvidence.js').createSpectatorChainEvidenceController>,
  *   spectatorChainHttpController: ReturnType<import('../spectatorChainHttp.js').createSpectatorChainHttpController>,
  *   spectatorPowerupFeedController: ReturnType<import('../spectatorPowerupFeed.js').createSpectatorPowerupFeedController>,
  *   spectatorTurnStateController: ReturnType<import('../controllers/spectatorTurnStateController.js').createSpectatorTurnStateController>,
 *   submissionCancelController: ReturnType<import('../submissions/cancelSubmission.js').createCancelSubmission>,
 *   submissionDependencyEvaluationController: ReturnType<import('../submissions/getDependencyEvaluation.js').createGetDependencyEvaluation>,
 *   submissionPostController: ReturnType<import('../submissions/postSubmission.js').createPostSubmission>,
 *   submissionRetryController: ReturnType<import('../submissionRetryController.js').createSubmissionRetryController>,
 *   timeoutAuthz: ReturnType<import('../../middleware/timeoutAuthz.js').createTimeoutAuthz>,
  *   timeoutRealtimeService: ReturnType<import('../../services/timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
  *   timeoutResolutionService: ReturnType<import('../../services/timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
  *   timerResyncService: ReturnType<import('../../services/timer/timerResyncService.js').createTimerResyncService>,
  *   turnGuessesController: ReturnType<import('../controllers/turnGuessesController.js').createTurnGuessesController>,
 *   turnDisambiguateController: ReturnType<import('../controllers/turnDisambiguateController.js').createTurnDisambiguateController>,
 *   uc44SignalAccessGuard: ReturnType<import('../middleware/uc44SignalAccessGuard.js').createUc44SignalAccessGuard>,
 *   uc44SubmissionAuthGuard: ReturnType<import('../middleware/uc44SubmissionAuthGuard.js').createUc44SubmissionAuthGuard>
 * }} options
 */
export function createMatchRouter({
  chainResyncService,
  authoritativeAuthz,
  authoritativeStateGuard,
  connectionExplanationHistoryApi,
  connectionExplanationSupportingRecordsApi,
  connectionMetadataContextsApi,
  connectionMetadataHistoryApi,
  currentMatchController,
  disconnectDiagnosticsController,
  evidenceReferenceController,
  getSuspiciousAuditFeedController,
  getSuspiciousAuditSummaryController,
  getOperationalSignalsController,
  getReliabilitySummaryController,
  joinMatchSessionController,
  matchParticipantRatingsController,
  requireSession,
  sessionAuth,
  matchSessionGuard,
  matchPlayerSearchController,
  postMatchActionController,
  matchSubmissionAuthGuard,
  matchTurnStateController,
  operationalSignalsController,
  reconnectController,
  spectatorAccessGuard,
  spectatorChainEvidenceController,
  spectatorChainHttpController,
  spectatorPowerupFeedController,
  spectatorTurnStateController,
  submissionCancelController,
  submissionDependencyEvaluationController,
  submissionPostController,
  submissionRetryController,
  timeoutAuthz,
  timeoutRealtimeService,
  timeoutResolutionService,
  timerResyncService,
  turnGuessesController,
  turnDisambiguateController,
  uc44SignalAccessGuard,
  uc44SubmissionAuthGuard
}) {
  const router = express.Router();

  router.use(createChainRoutes({
    chainResyncService,
    requireSession
  }));
  router.use(createTurnRoutes({
    requireSession,
    matchSubmissionAuthGuard,
    sessionAuth,
    operationalSignalsController,
    submissionCancelController,
    submissionDependencyEvaluationController,
    submissionPostController,
    submissionRetryController,
    turnGuessesController,
    turnDisambiguateController,
    uc44SignalAccessGuard,
    uc44SubmissionAuthGuard
  }));
  router.use(createMatchParticipantRatingsRoutes({
    matchParticipantRatingsController
  }));
  router.get(
    '/current',
    sessionAuth.requireActor(),
    currentMatchController.get
  );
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
    '/:matchId/spectator/powerups/feed',
    spectatorAccessGuard.requireSpectator(),
    spectatorPowerupFeedController.get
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
  router.post(
    '/:matchId/join-session',
    matchSessionGuard.requireParticipant(),
    joinMatchSessionController.join
  );
  router.post(
    '/:matchId/resync',
    matchSessionGuard.requireParticipant(),
    joinMatchSessionController.resync
  );
  router.post(
    '/:matchId/reconnect',
    matchSessionGuard.requireParticipant(),
    reconnectController.post
  );
  router.post(
    '/:matchId/actions',
    matchSessionGuard.requireReviewAccess(),
    authoritativeAuthz.requireActionRole(),
    authoritativeStateGuard,
    postMatchActionController.post
  );
  router.get(
    '/:matchId/suspicious-actions/summary',
    matchSessionGuard.requireReviewAccess(),
    authoritativeAuthz.requireAdminAuditRole(),
    getSuspiciousAuditSummaryController.get
  );
  router.get(
    '/:matchId/suspicious-actions',
    matchSessionGuard.requireReviewAccess(),
    authoritativeAuthz.requireAdminAuditRole(),
    getSuspiciousAuditFeedController.get
  );
  router.get(
    '/:matchId/operational-signals',
    matchSessionGuard.requireReviewAccess(),
    getOperationalSignalsController.get
  );
  router.get(
    '/:matchId/reliability-summary',
    matchSessionGuard.requireReviewAccess(),
    getReliabilitySummaryController.get
  );
  router.get(
    '/:matchId/disconnect-diagnostics',
    matchSessionGuard.requireReviewAccess(),
    disconnectDiagnosticsController.get
  );

  return router;
}
