/* Purpose: Assemble the registration feature application and expose a runnable HTTP server. */
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import { createDirectMessagesRouter } from "./directMessages/index.js";
import { createFriendsRouter } from "./friends/friendsRoutes.js";
import { createLobbyChatRouter } from "./lobby/index.js";
import { createLobbyInviteRouter } from "./lobbyInviteRoutes.js";
import { createRankedMatchmakingRouter } from "./matchmaking/rankedMatchmakingRoutes.js";
import { createMatchmakingRouter } from "./routes/matchmaking.routes.js";
import { createPublicLobbyRouter } from "./publicLobbyRoutes.js";
import { createSpectateInviteRouter } from "./spectate/spectateInviteRoutes.js";
import { createAuthRouter } from "./auth/routes.js";
import { createDatasetRefreshAdminRouter } from "./admin/datasetRefresh/index.js";
import { createGraphIngestionRouter } from "./admin/graph-ingestion-routes.js";
import { createCompetitiveRatingRouter } from "./competitiveRating/competitiveRatingRoutes.js";
import { createCompetitiveLeaderboardController } from "./leaderboards/index.js";
import { createPrivateLobbyRouter } from "./lobbies/privateLobbyRoutes.js";
import { createMatchParticipantRatingsController } from "./matches/matchParticipantRatingsController.js";
import { createMatchPowerupController } from "./matchPowerups/matchPowerupController.js";
import { createOpponentPowerupUsageController } from "./matchPowerups/opponentPowerupUsageController.js";
import { createOpponentPowerupUsageRoutes } from "./matchPowerups/opponentPowerupUsageRoutes.js";
import { createPowerupFeedbackController } from "./matchPowerups/powerupFeedbackController.js";
import { createPowerupFeedbackRoutes } from "./matchPowerups/powerupFeedbackRoutes.js";
import { createMatchPowerupRoutes } from "./matchPowerups/matchPowerupRoutes.js";
import { createRequireOpponentUsageAccess } from "./matchPowerups/requireOpponentUsageAccess.js";
import { createRequireMatchFeedbackAccess } from "./matchPowerups/requireMatchFeedbackAccess.js";
import { createMatchPowerupRequireParticipant } from "./matchPowerups/requireMatchParticipant.js";
import { createMatchRatingOutcomeController } from "./rankedMatches/matchRatingOutcomeController.js";
import { createMatchRatingOutcomeRoutes } from "./rankedMatches/matchRatingOutcomeRoutes.js";
import { createPrematchPowerupLoadoutController } from "./prematch/powerupLoadoutController.js";
import { createPrematchPowerupLoadoutRouter } from "./prematch/powerupLoadoutRoutes.js";
import { createIdempotencyKeyMiddleware } from "./middleware/idempotencyKey.js";
import { createAuthoritativeAuthz } from "./middleware/authoritativeAuthz.js";
import { createAuthoritativeStateGuard } from "./middleware/authoritativeStateGuard.js";
import { createLobbyRateLimitMiddleware } from "./middleware/lobbyRateLimit.js";
import { createMatchSessionGuard } from "./middleware/matchSessionGuard.js";
import { createMatchSubmissionAuthGuard } from "./middleware/matchSubmissionAuthGuard.js";
import { createSessionAuth as createSubmissionSessionAuth } from "./middleware/sessionAuth.js";
import { createRequirePracticeAccess } from "./middleware/requirePracticeAccess.js";
import { createPrivateLobbyAccessGuard } from "./middleware/privateLobbyAccess.js";
import { createPublicLobbyAuthGuard } from "./middleware/publicLobbyAuth.js";
import { createRequireMatchParticipant } from "./prematch/requireMatchParticipant.js";
import { createRequireSession } from "./middleware/requireSession.js";
import { createRequireRole } from "./middleware/requireRole.js";
import { createUc44SignalAccessGuard } from "./middleware/uc44SignalAccessGuard.js";
import { createUc44SubmissionAuthGuard } from "./middleware/uc44SubmissionAuthGuard.js";
import { createMatchRouter } from "./matches/routes.js";
import { createPracticeRouter } from "./practice/routes.js";
import { createCloseSinglePlayerPracticeFullPathHandler } from "./practice/closeSinglePlayerPracticeFullPath.js";
import { createGiveUpSinglePlayerPracticeHandler } from "./practice/giveUpSinglePlayerPractice.js";
import { createJoinMatchController } from "./controllers/joinMatchController.js";
import { createMatchPlayerSearchController } from "./controllers/matchPlayerSearchController.js";
import { createMatchTurnStateController } from "./controllers/matchTurnStateController.js";
import { createSpectatorTurnStateController } from "./controllers/spectatorTurnStateController.js";
import { createTurnDisambiguateController } from "./controllers/turnDisambiguateController.js";
import { createTurnGuessesController } from "./controllers/turnGuessesController.js";
import { createCancelSubmission } from "./submissions/cancelSubmission.js";
import { createGetDependencyEvaluation } from "./submissions/getDependencyEvaluation.js";
import { createPostSubmission } from "./submissions/postSubmission.js";
import { createDisconnectDiagnosticsController } from "./disconnectDiagnosticsController.js";
import { createReconnectController } from "./reconnectController.js";
import { createCurrentMatchController } from "./currentMatchController.js";
import { createGetSinglePlayerPracticeFullPathHandler } from "./practice/getSinglePlayerPracticeFullPath.js";
import { createStartSinglePlayerPracticeHandler } from "./practice/startSinglePlayerPractice.js";
import { createGetSinglePlayerPracticeStateHandler } from "./practice/getSinglePlayerPracticeState.js";
import { createSearchSinglePlayerPlayersHandler } from "./practice/searchSinglePlayerPlayers.js";
import { createSubmitSinglePlayerConnectionHandler } from "./practice/submitSinglePlayerConnection.js";
import { createExitSinglePlayerPracticeHandler } from "./practice/exitSinglePlayerPractice.js";
import { createOperationalSignalsController } from "./operationalSignalsController.js";
import { createSubmissionRetryController } from "./submissionRetryController.js";
import { createConnectionExplanationHistoryApi } from "./connectionExplanationHistoryApi.js";
import { createConnectionExplanationSupportingRecordsApi } from "./connectionExplanationSupportingRecordsApi.js";
import { createConnectionMetadataContextsApi } from "./connectionMetadataContextsApi.js";
import { createConnectionMetadataHistoryApi } from "./connectionMetadataHistoryApi.js";
import { createEvidenceReferenceController } from "./matches/evidenceReferenceController.js";
import { createGetSuspiciousAuditFeedController } from "./matches/getSuspiciousAuditFeed.js";
import { createGetSuspiciousAuditSummaryController } from "./matches/getSuspiciousAuditSummary.js";
import { createGetOperationalSignalsController } from "./matches/getOperationalSignals.js";
import { createGetReliabilitySummaryController } from "./matches/getReliabilitySummary.js";
import { createJoinMatchSessionController } from "./matches/joinMatchSession.js";
import { createSpectatorChainEvidenceController } from "./spectatorChainEvidence.js";
import { createSpectatorChainHttpController } from "./spectatorChainHttp.js";
import { createSpectatorPowerupFeedController } from "./spectatorPowerupFeed.js";
import { createPostMatchActionController } from "./matches/postMatchAction.js";
import { createSecurityEventLogger } from "../observability/security-events.js";
import { createRegistrationMetrics } from "../observability/registration-metrics.js";
import {
  createJoinFlowLogger,
  createTurnSubmissionLogger,
} from "../observability/logger.js";
import { getAuthPolicy } from "../config/authPolicy.js";
import { getAuthTotpConfig } from "../config/authTotp.js";
import {
  getDemoPlayerSelectionEnv,
  getDatasetRefreshEnv,
  getJoinMatchEnv,
  getTurnSubmissionEnv,
} from "../config/env.js";
import { getGraphMaintenanceConfig } from "../config/graph-maintenance-config.js";
import { createSqliteConnection } from "../db/sqlite.js";
import { errorHandler } from "./error-handler.js";
import { createGuestAuthzGuard } from "./guest/guestAuthzGuard.js";
import { createGuestSessionRouter } from "./guest/guestSessionRoutes.js";
import { createValidationRelationshipRouter } from "./internal/validation-relationship-routes.js";
import { createProfileRouter } from "./profileRoutes.js";
import { createJoinMatchRouter } from "./routes/matchRoutes.js";
import { createDirectMessageAccessGuard } from "../auth/directMessageAccessGuard.js";
import { createRequireLobbyParticipant } from "../auth/requireLobbyParticipant.js";
import { createSpectatorAccessGuard } from "../auth/spectatorAccess.js";
import { createRbacGuard } from "../middleware/rbac.js";
import { createSessionAuthMiddleware } from "../middleware/sessionAuth.js";
import { createTimeoutAuthz } from "../middleware/timeoutAuthz.js";
import { createAuthenticatedSessionModel } from "../models/auth/AuthenticatedSession.js";
import { createAuthenticationAttemptModel } from "../models/auth/AuthenticationAttempt.js";
import { createMfaChallengeModel } from "../models/auth/MfaChallenge.js";
import { createMfaTotpSetupModel } from "../models/auth/MfaTotpSetup.js";
import { createRegisteredPlayerAccountModel } from "../models/auth/RegisteredPlayerAccount.js";
import { createCompetitiveLeaderboardOperationalEventModel } from "../models/leaderboards/competitiveLeaderboardOperationalEventModel.js";
import { createCompetitiveRatingOperationalEventModel } from "../models/competitiveRating/competitiveRatingOperationalEventModel.js";
import { createMatchParticipantRatingOperationalEventModel } from "../models/matchParticipantRatings/matchParticipantRatingOperationalEventModel.js";
import { createMatchRatingOperationalEventModel } from "../models/matchRating/matchRatingOperationalEventModel.js";
import { createDirectMessageRetentionPolicy } from "../models/directMessages/DirectMessageRetentionPolicy.js";
import { createRegistrationRouter } from "./routes/registration.routes.js";
import { createGuestOperationalEventModel } from "../models/guest/guestOperationalEventModel.js";
import { createGuestSessionModel } from "../models/guest/guestSessionModel.js";
import { createGuestThrottlePolicyModel } from "../models/guest/guestThrottlePolicyModel.js";
import { createPlayerAccountModel } from "../models/player-account.js";
import { createPlayerCompetitiveProfileModel } from "../models/player-competitive-profile.js";
import { createPlayerMatchHistoryModel } from "../models/player-match-history.js";
import { VALIDATION_READ_MODES } from "../models/relationship-update-batch.js";
import { createPlayerRelationshipRepository } from "../graph/player-relationship-repository.js";
import { createRegistrationAttemptWindowModel } from "../models/registration-attempt-window.js";
import { createRegistrationIdempotencyModel } from "../models/registration-idempotency.js";
import { createGraphIndexMonitorJob } from "../jobs/graph-index-monitor-job.js";
import { createRunScheduledDatasetRefreshJob } from "../jobs/datasetRefresh/runScheduledDatasetRefresh.js";
import { createDailySnapshotPruningJob } from "../jobs/datasetRefresh/dailySnapshotPruningJob.js";
import { createRelationshipRecoveryJob } from "../jobs/relationship-recovery-job.js";
import { createCooldownPolicy } from "../services/guest/cooldownPolicy.js";
import { createGuestOperationalEventService } from "../services/guest/guestOperationalEventService.js";
import { createGuestRealtimeIntegrityService } from "../services/guest/guestRealtimeIntegrityService.js";
import { createGuestSessionManager } from "../services/guest/guestSessionManager.js";
import { createGuestStartFlowService } from "../services/guest/guestStartFlowService.js";
import { createCanonicalPlayerIdentityResolutionService } from "../services/canonical-player-identity-resolution-service.js";
import { createSubmissionFeedbackPublisher } from "../realtime/submissionFeedbackPublisher.js";
import { createCanonicalPlayerResolver } from "../validation/canonicalPlayerResolver.js";
import { createConflictPrecedencePolicy } from "../services/conflictPrecedencePolicy.js";
import { createConflictResolutionStore } from "../services/conflictResolutionStore.js";
import { createDependencyPolicyService } from "../services/dependencyPolicyService.js";
import { createMatchProgressSnapshotService } from "../services/matchProgressSnapshotService.js";
import { createSubmissionLatencyMetricsService } from "../services/submissionLatencyMetricsService.js";
import { createSubmissionValidationService } from "../services/submissionValidationService.js";
import { createUnavailableGuidanceService } from "../services/unavailableGuidanceService.js";
import { createUsedPlayerReservationStore } from "../services/usedPlayerReservationStore.js";
import { createDirectMessageModerationRepository } from "../services/directMessages/directMessageModerationRepository.js";
import { createDirectMessageModerationService } from "../services/directMessages/directMessageModerationService.js";
import { createDirectMessagePermissionService } from "../services/directMessages/directMessagePermissionService.js";
import { createDirectMessageRateLimitService } from "../services/directMessages/directMessageRateLimitService.js";
import { createDirectMessageRepository } from "../services/directMessages/directMessageRepository.js";
import { createDirectMessageRetentionService } from "../services/directMessages/directMessageRetentionService.js";
import { createDirectMessageService } from "../services/directMessages/directMessageService.js";
import { createSendIdempotencyRepository } from "../services/directMessages/sendIdempotencyRepository.js";
import { createGraphIngestionService } from "../services/graph-ingestion-service.js";
import { createGraphMaintenanceObservabilityService } from "../services/graph-maintenance-observability-service.js";
import { createGraphMaintenanceRequestValidator } from "../services/graph-maintenance-request-validator.js";
import { createGraphRecoveryService } from "../services/graph-recovery-service.js";
import { createCandidateDatasetService } from "../services/datasetRefresh/candidateDatasetService.js";
import { createDatasetPublicationService } from "../services/datasetRefresh/datasetPublicationService.js";
import { createDatasetRefreshMetricsService } from "../services/datasetRefresh/datasetRefreshMetricsService.js";
import { createDatasetVersionRepository } from "../services/datasetRefresh/datasetVersionRepository.js";
import { createRefreshFailureAlertService } from "../services/datasetRefresh/refreshFailureAlertService.js";
import { createRefreshRetryPolicy } from "../services/datasetRefresh/refreshRetryPolicy.js";
import { createRefreshRunAuditService } from "../services/datasetRefresh/refreshRunAuditService.js";
import { createRefreshRunRepository } from "../services/datasetRefresh/refreshRunRepository.js";
import { createSourceFailureClassifier } from "../services/datasetRefresh/sourceFailureClassifier.js";
import { createSourceIngestionClient } from "../services/datasetRefresh/sourceIngestionClient.js";
import { createSourceNormalizationService } from "../services/datasetRefresh/sourceNormalizationService.js";
import { createSnapshotPruningService } from "../services/datasetRefresh/snapshotPruningService.js";
import { createConnectionMetadataChannel } from "../realtime/connectionMetadataChannel.js";
import { createConnectionExplanationChannel } from "../realtime/connectionExplanationChannel.js";
import { createConnectionValidationPublisher } from "../realtime/connectionValidationPublisher.js";
import { createMatchPowerupFeedbackGateway } from "../realtime/matchPowerupFeedbackGateway.js";
import { createMatchPowerupGateway } from "../realtime/matchPowerupGateway.js";
import { createOpponentPowerupUsageGateway } from "../realtime/opponentPowerupUsageGateway.js";
import { createSpectatorChainWs } from "../realtime/spectatorChainWs.js";
import { createTurnChannel } from "../realtime/turnChannel.js";
import { createDirectMessageBroadcaster } from "../realtime/directMessages/directMessageBroadcaster.js";
import { createDirectMessageChannel } from "../realtime/directMessages/directMessageChannel.js";
import { createSpectateInviteEventsPublisher } from "../realtime/spectateInviteEvents.js";
import { createFriendPresenceService } from "../services/friendPresenceService.js";
import { createFriendsPresenceService } from "../services/friends/friendsPresenceService.js";
import { createFriendRequestNotifier } from "../notifications/friendRequestNotifier.js";
import { createSpectateInviteNotifier } from "../notifications/spectateInviteNotifier.js";
import { createInviteCodeService } from "../services/inviteCodeService.js";
import { createInviteDeliveryService } from "../services/inviteDeliveryService.js";
import { createJoinAttemptService } from "../services/joinAttemptService.js";
import { createLobbyConnectionService } from "../services/lobbyConnectionService.js";
import { createLobbyConnectService } from "../services/lobbyConnectService.js";
import { createLobbyCreateService } from "../services/lobbyCreateService.js";
import { createLobbyErrorCatalog } from "../services/lobbyErrorCatalog.js";
import { createLobbyIdService } from "../services/lobbyIdService.js";
import { createLobbyInviteService } from "../services/lobbyInviteService.js";
import { createPrivateLobbyLifecycleService } from "../services/privateLobbyLifecycleService.js";
import { createPrivateLobbyRematchService } from "../services/privateLobbyRematchService.js";
import { createPrivateLobbyStartService } from "../services/privateLobbyStartService.js";
import { createPrivateLobbyStateService } from "../services/privateLobbyStateService.js";
import { createPrivateLobbyPowerupLoadoutService } from "../services/privateLobbyPowerupLoadoutService.js";
import { createLobbyParticipantService } from "../services/lobbyParticipantService.js";
import { createLobbyRepository } from "../services/lobbyRepository.js";
import { createPrivateLobbyJoinService } from "../services/privateLobbyJoinService.js";
import { createMatchmakingService } from "../services/matchmakingService.js";
import { createMatchStartLoadoutAssignmentService } from "../services/matchSetup/matchStartLoadoutAssignmentService.js";
import { createMatchPowerupActivationService } from "../services/matchPowerups/matchPowerupActivationService.js";
import { createMatchPowerupAvailabilityService } from "../services/matchPowerups/matchPowerupAvailabilityService.js";
import { createOpponentPowerupUsageService } from "../services/matchPowerups/opponentPowerupUsageService.js";
import { createOpponentUsageAudienceService } from "../services/matchPowerups/opponentUsageAudienceService.js";
import { createOpponentUsagePresentationService } from "../services/matchPowerups/opponentUsagePresentationService.js";
import { createOpponentUsageReconnectService } from "../services/matchPowerups/opponentUsageReconnectService.js";
import { createOpponentUsageReviewService } from "../services/matchPowerups/opponentUsageReviewService.js";
import { createPowerupFallbackRecoveryService } from "../services/matchPowerups/powerupFallbackRecoveryService.js";
import { createPowerupFeedbackAudienceService } from "../services/matchPowerups/powerupFeedbackAudienceService.js";
import { createPowerupFeedbackService } from "../services/matchPowerups/powerupFeedbackService.js";
import { createPowerupHistoryService } from "../services/matchPowerups/powerupHistoryService.js";
import { createPowerupReconnectSyncService } from "../services/matchPowerups/powerupReconnectSyncService.js";
import { createMatchPowerupResyncService } from "../services/matchPowerups/matchPowerupResyncService.js";
import { createMatchPowerupValidationService } from "../services/matchPowerups/matchPowerupValidationService.js";
import { createPowerupConflictPolicy } from "../services/matchPowerups/powerupConflictPolicy.js";
import { createPowerupStateVersionService } from "../services/matchPowerups/powerupStateVersionService.js";
import { createPrematchPowerupLoadoutService } from "../services/matchSetup/prematchPowerupLoadoutService.js";
import { createPrematchPowerupLoadoutValidationService } from "../services/matchSetup/prematchPowerupLoadoutValidationService.js";
import { createPrematchPowerupSaveRecoveryService } from "../services/matchSetup/prematchPowerupSaveRecoveryService.js";
import { createRankedMatchmakingRecoveryService } from "../services/matchmaking/rankedMatchmakingRecoveryService.js";
import { createRankedMatchmakingRequestPolicy } from "../services/matchmaking/rankedMatchmakingRequestPolicy.js";
import { createRankedMatchmakingSelectionService } from "../services/matchmaking/rankedMatchmakingSelectionService.js";
import { createRankedMatchmakingStatusMapper } from "../services/matchmaking/rankedMatchmakingStatusMapper.js";
import { createRankedMatchmakingTelemetryService } from "../services/matchmaking/rankedMatchmakingTelemetryService.js";
import { createConcurrentMatchmakingService } from "../modules/matchmaking/services/concurrentMatchmakingService.js";
import { createMatchmakingAccessControl } from "../modules/matchmaking/middleware/matchmakingAccessControl.js";
import { createRequestController } from "../modules/matchmaking/controllers/requestController.js";
import { createPolicyController } from "../modules/matchmaking/controllers/policyController.js";
import { createOperationalSummaryController } from "../modules/matchmaking/controllers/operationalSummaryController.js";
import { createRetryController } from "../modules/matchmaking/controllers/retryController.js";
import { MATCHMAKING_TRIGGER_TYPE } from "../modules/matchmaking/policy/matchmakingPolicy.js";
import { createPublicLobbyCreateService } from "../services/publicLobbyCreateService.js";
import { createPublicLobbyLeaveService } from "../services/publicLobbyLeaveService.js";
import { createPublicLobbyStateService } from "../services/publicLobbyStateService.js";
import { createJoinDeduplicationService } from "../services/joinDeduplicationService.js";
import { createJoinPlacementService } from "../services/joinPlacementService.js";
import { createJoinValidationService } from "../services/joinValidationService.js";
import { createLobbyEventsPublisher } from "../services/realtime/lobbyEvents.js";
import { createRankedMatchmakingEventPublisher } from "../realtime/matchmaking/rankedMatchmakingEventPublisher.js";
import { createPublicLobbyEventsPublisher } from "../services/realtime/publicLobbyEvents.js";
import { createLobbyInviteEventsPublisher } from "../services/realtime/lobbyInviteEvents.js";
import { createRankedMatchmakingMatchService } from "../services/matchmaking/rankedMatchmakingMatchService.js";
import { createRankedMatchmakingQueueService } from "../services/matchmaking/rankedMatchmakingQueueService.js";
import { createRankedMatchmakingController } from "./matchmaking/rankedMatchmakingController.js";
import { createFriendsEventsPublisher } from "../realtime/friendsEvents.js";
import { createMatchChannel } from "../realtime/matchChannel.js";
import { createMatchTurnWebSocketServer } from "../realtime/matchTurnWebSocketServer.js";
import { createRankedMatchmakingWebSocketServer } from "../realtime/rankedMatchmakingWebSocketServer.js";
import { createNotificationPublisher } from "../realtime/notificationPublisher.js";
import { createNotificationWebSocketServer } from "../realtime/notificationWebSocketServer.js";
import { createConnectionExplanationAccessService } from "../services/connectionExplanationAccessService.js";
import { createConnectionExplanationRepository } from "../services/connectionExplanationRepository.js";
import { createConnectionExplanationService } from "../services/connectionExplanationService.js";
import { createConnectionMetadataAccessService } from "../services/connectionMetadataAccessService.js";
import { createConnectionMetadataRepository } from "../services/connectionMetadataRepository.js";
import { createConnectionMetadataService } from "../services/connectionMetadataService.js";
import {
  createLobbyChatRealtimePublisher,
  createLobbyChatSocket,
} from "../realtime/lobby/index.js";
import { createConnectionValidationService } from "../services/validation/connectionValidationService.js";
import { createOperationalSignalsService } from "../services/operationalSignalsService.js";
import { createPlayerSubmissionValidationService } from "../services/playerSubmissionValidationService.js";
import { createChainEventMapper } from "../services/chain/chainEventMapper.js";
import { createChainRealtimeService } from "../services/chain/chainRealtimeService.js";
import { createChainResyncService } from "../services/chain/chainResyncService.js";
import { createChainSnapshotService } from "../services/chain/chainSnapshotService.js";
import { createMatchRuntimeService } from "../services/validation/matchRuntimeService.js";
import { createMatchTurnStateService } from "../services/validation/matchTurnStateService.js";
import { createNhlEvidenceLookupService } from "../services/validation/nhlEvidenceLookupService.js";
import { createPlayerIdentityResolutionService } from "../services/validation/playerIdentityResolutionService.js";
import { createValidationEvidenceService } from "../services/validation/validationEvidenceService.js";
import { createValidationLatencyMetricsService } from "../services/validation/validationLatencyMetricsService.js";
import { createChainService } from "../services/chainService.js";
import { createTeammateValidationService } from "../services/teammateValidationService.js";
import { createTurnAdvanceService } from "../services/turnAdvanceService.js";
import { createTurnAvailabilityService } from "../services/turnAvailabilityService.js";
import { createTurnDuplicateService } from "../services/turnDuplicateService.js";
import { createTurnGuessService } from "../services/turnGuessService.js";
import { createTurnInputService } from "../services/turnInputService.js";
import { createTurnTimerService } from "../services/turnTimerService.js";
import { createTimerResyncService } from "../services/timer/timerResyncService.js";
import { createTimerService } from "../services/timer/timerService.js";
import { createTimeoutEventMapper } from "../services/timeout/timeoutEventMapper.js";
import { createTimeoutRealtimeService } from "../services/timeout/timeoutRealtimeService.js";
import { createTimeoutResolutionService } from "../services/timeout/timeoutResolutionService.js";
import { createSpectatorInputGuard } from "../services/match/spectatorInputGuard.js";
import { createSpectateInviteAcceptanceService } from "../services/spectate/spectateInviteAcceptanceService.js";
import { createSpectateInviteMetrics } from "../services/spectate/spectateInviteMetrics.js";
import { createSpectateInviteQueueWorker } from "../services/spectate/spectateInviteQueueWorker.js";
import { createSpectateInviteRepository } from "../services/spectate/spectateInviteRepository.js";
import { createSpectateInviteRetryPolicy } from "../services/spectate/spectateInviteRetryPolicy.js";
import { createSpectateInviteService } from "../services/spectate/spectateInviteService.js";
import { createSpectateRealtimeJoinService } from "../services/spectate/spectateRealtimeJoinService.js";
import { createSpectateStateFilter } from "../services/spectate/spectateStateFilter.js";
import { createSpectatorChainMetrics } from "../services/spectatorChainMetrics.js";
import { createSpectatorChainPolicy } from "../services/spectatorChainPolicy.js";
import { createSpectatorChainResyncService } from "../services/spectatorChainResync.js";
import { createSpectatorChainRetryPolicy } from "../services/spectatorChainRetry.js";
import { createSpectatorChainSnapshotService } from "../services/spectatorChainSnapshot.js";
import { createValidationFeedbackService } from "../services/validationFeedbackService.js";
import { createRateLimitService } from "../services/rateLimitService.js";
import { createProfileDataAccessService } from "../services/profileDataAccessService.js";
import { createProfileErrorStateService } from "../services/profileErrorStateService.js";
import { createProfileSessionValidationService } from "../services/profileSessionValidationService.js";
import { createProfileSummaryService } from "../services/profileSummaryService.js";
import { createMatchOutcomeProfileSyncService } from "../services/matchOutcomeProfileSyncService.js";
import { createRetryWindowPolicy } from "../services/guest/retryWindowPolicy.js";
import { createOperationalSignalRepository } from "../services/realtime/operationalSignalRepository.js";
import { createOperationalSignalEmitter } from "../services/realtime/operationalSignalEmitter.js";
import { createRealtimeMatchService } from "../services/realtime/realtimeMatchService.js";
import { createValidateCanonicalRelationship } from "../validation/authoritative-state/validateCanonicalRelationship.js";
import { createMatchStateOrderingService } from "../services/realtime/matchStateOrderingService.js";
import { createMatchStateBroadcastService } from "../services/realtime/matchStateBroadcastService.js";
import { createRapidUpdateBatchDispatcher } from "../services/realtime/rapidUpdateBatchDispatcher.js";
import { createSubscribeMatchUpdates } from "./matches/subscribeMatchUpdates.js";
import { createRejoinResyncService } from "../services/realtime/rejoinResyncService.js";
import { createOutageActionRejectionService } from "../services/realtime/outageActionRejectionService.js";
import { createReliabilitySummaryService } from "../services/realtime/reliabilitySummaryService.js";
import { createActionValidityEvaluator } from "../services/realtime/actionValidityEvaluator.js";
import { createConflictResolutionService } from "../services/realtime/conflictResolutionService.js";
import { createDisconnectionTimerPolicyService } from "../services/realtime/disconnectionTimerPolicyService.js";
import { createConnectionStatePolicy } from "../services/connection/connectionStatePolicy.js";
import { createDisconnectDetectionService } from "../services/connection/disconnectDetectionService.js";
import { createReconnectService } from "../services/connection/reconnectService.js";
import { createReconnectIdentityGuard } from "../services/auth/reconnectIdentityGuard.js";
import { createTurnTimerAuthorityService } from "../services/match/turnTimerAuthorityService.js";
import { createTimeoutOutcomeResolver } from "../services/match/timeoutOutcomeResolver.js";
import { createTimeoutResultDeliveryService } from "../services/match/timeoutResultDeliveryService.js";
import { createTimeoutResultPolicy } from "../services/match/timeoutResultPolicy.js";
import { createDisconnectDiagnosticsRecorder } from "../services/telemetry/disconnectDiagnosticsRecorder.js";
import { createMatchEventPublisher } from "../realtime/matchEventPublisher.js";
import { createConnectionStatusGateway } from "../realtime/connectionStatusGateway.js";
import { createResyncSnapshotGateway } from "../realtime/resyncSnapshotGateway.js";
import { createTimeoutOutcomeGateway } from "../realtime/timeoutOutcomeGateway.js";
import { createPlayerSearchService } from "../services/validation/playerSearchService.js";
import { createChatHistoryService } from "../lobby/chat/chatHistoryService.js";
import { createChatIdempotencyStore } from "../lobby/chat/chatIdempotencyStore.js";
import { createChatMetrics } from "../lobby/chat/chatMetrics.js";
import { createChatModerationAuditStore } from "../lobby/chat/chatModerationAuditStore.js";
import { createChatModerationService } from "../lobby/chat/chatModerationService.js";
import { createChatPolicyService } from "../lobby/chat/chatPolicy.js";
import { createChatRateLimiter } from "../lobby/chat/chatRateLimiter.js";
import { createPracticeRepository } from "../practice/repository/practiceRepository.js";
import { createChainProgressService } from "../practice/services/chainProgressService.js";
import { createChallengeGenerationPolicy } from "../practice/services/challengeGenerationPolicy.js";
import { createCompletionResultService } from "../practice/services/completionResultService.js";
import { createExitPracticeAttemptService } from "../practice/services/exitPracticeAttemptService.js";
import { createGiveUpPracticeAttemptService } from "../practice/services/giveUpPracticeAttemptService.js";
import { createNhlValidationGateway } from "../practice/services/nhlValidationGateway.js";
import { createRejectionEvaluationService } from "../practice/services/rejectionEvaluationService.js";
import { createRejectionPayloadBuilder } from "../practice/services/rejectionPayloadBuilder.js";
import { createStartPracticeAttemptService } from "../practice/services/startPracticeAttemptService.js";
import { createSubmissionOutcomeTimingService } from "../practice/services/submissionOutcomeTimingService.js";
import { createSubmitConnectionService } from "../practice/services/submitConnectionService.js";
import { createFullConnectionPathService } from "../practice/services/fullConnectionPathService.js";
import { createSearchPracticePlayersService } from "../practice/services/searchPracticePlayersService.js";
import { createChatSendService } from "../lobby/chat/chatSendService.js";
import { createChatError } from "./errors/chatErrorResponse.js";
import { createFriendRequestExpiryWorker } from "../services/friends/friendRequestExpiryWorker.js";
import { createFriendRequestRepository } from "../services/friends/friendRequestRepository.js";
import { createFriendRequestResponseService } from "../services/friends/friendRequestResponseService.js";
import { createFriendRequestService } from "../services/friends/friendRequestService.js";
import { createFriendRemoveService } from "../services/friends/friendRemoveService.js";
import { createFriendSearchService } from "../services/friends/friendSearchService.js";
import { createFriendshipRepository } from "../services/friends/friendshipRepository.js";
import { createFriendsIdempotencyService } from "../services/friends/friendsIdempotencyService.js";
import { createFriendsLimitPolicy } from "../services/friends/friendsLimitPolicy.js";
import { createFriendsListService } from "../services/friends/friendsListService.js";
import { createFriendsMetrics } from "../services/friends/friendsMetrics.js";
import { createAuthOperationalEventLogger } from "../services/auth/AuthOperationalEventLogger.js";
import { createLockoutPolicyService } from "../services/auth/LockoutPolicyService.js";
import { createLoginService } from "../services/auth/LoginService.js";
import { createMfaTotpSetupService } from "../services/auth/MfaTotpSetupService.js";
import { createMfaVerificationService } from "../services/auth/MfaVerificationService.js";
import { createProfileCompletenessService } from "../services/auth/ProfileCompletenessService.js";
import { createQrCodeSvgRenderer } from "../services/auth/QrCodeSvgRenderer.js";
import { createRegistrationCreateService } from "../services/registration-create-service.js";
import { createRegistrationThrottleService } from "../services/registration-throttle-service.js";
import { createRegistrationTransactionService } from "../services/registration-transaction-service.js";
import { createRegistrationValidationService } from "../services/registration-validation-service.js";
import { createRoleAccessService } from "../services/auth/RoleAccessService.js";
import { createSessionReplacementService } from "../services/auth/SessionReplacementService.js";
import { createSessionPresenceService } from "../services/auth/sessionPresenceService.js";
import { createSessionValidityGuard } from "../services/auth/SessionValidityGuard.js";
import { createCompetitiveLeaderboardPolicy } from "../policies/leaderboards/competitiveLeaderboardPolicy.js";
import { createCompetitiveLeaderboardRepository } from "../repositories/leaderboards/competitiveLeaderboardRepository.js";
import { createCompetitiveRatingRepository } from "../repositories/competitiveRating/competitiveRatingRepository.js";
import { createMatchRatingRepository } from "../repositories/matchRating/matchRatingRepository.js";
import { createMatchParticipantRatingsRepository } from "../repositories/matchParticipantRatings/matchParticipantRatingsRepository.js";
import { createRankedMatchmakingRepository } from "../repositories/matchmaking/rankedMatchmakingRepository.js";
import { createCompetitiveLeaderboardService } from "../services/leaderboards/competitiveLeaderboardService.js";
import { createCompetitiveRatingAccessService } from "../services/competitiveRating/competitiveRatingAccessService.js";
import { createCompetitiveRatingEnsureService } from "../services/competitiveRating/competitiveRatingEnsureService.js";
import { createCompetitiveRatingMatchProjectionService } from "../services/competitiveRating/competitiveRatingMatchProjectionService.js";
import { createCompetitiveRatingOperationalEventService } from "../services/competitiveRating/competitiveRatingOperationalEventService.js";
import { createCompetitiveRatingReadService } from "../services/competitiveRating/competitiveRatingReadService.js";
import { createCompetitiveRatingRequestPolicy } from "../services/competitiveRating/competitiveRatingRequestPolicy.js";
import { createMatchRatingOperationalEventService } from "../services/matchRating/matchRatingOperationalEventService.js";
import { createMatchRatingOutcomeQueryService } from "../services/matchRating/matchRatingOutcomeQueryService.js";
import { createMatchRatingProcessingOrchestrator } from "../services/matchRating/matchRatingProcessingOrchestrator.js";
import { createMatchRatingRequestPolicy } from "../services/matchRating/matchRatingRequestPolicy.js";
import { createParticipantRatingStateService } from "../services/matchRating/participantRatingStateService.js";
import { createMatchRatingComputationService } from "../services/matchRating/matchRatingComputationService.js";
import { createMatchRatingReconciliationService } from "../services/matchRating/matchRatingReconciliationService.js";
import { createMatchRatingHoldService } from "../services/matchRating/matchRatingHoldService.js";
import { createProvisionalRatingPolicyService } from "../services/matchRating/provisionalRatingPolicyService.js";
import { createMatchParticipantRatingsOperationalEventService } from "../services/matchParticipantRatings/matchParticipantRatingsOperationalEventService.js";
import { createMatchParticipantRatingsQueryService } from "../services/matchParticipantRatings/matchParticipantRatingsQueryService.js";
import { createMatchParticipantRatingsRequestPolicy } from "../services/matchParticipantRatings/matchParticipantRatingsRequestPolicy.js";
import { createMatchParticipantRatingsResponseMapper } from "../services/matchParticipantRatings/matchParticipantRatingsResponseMapper.js";
import { createMatchParticipantRatingsRetryService } from "../services/matchParticipantRatings/matchParticipantRatingsRetryService.js";
import { createMatchParticipantRatingsVisibilityPolicyService } from "../services/matchParticipantRatings/matchParticipantRatingsVisibilityPolicyService.js";
import { createRefreshErrorMapper } from "./admin/datasetRefresh/refreshErrorMapper.js";
import { createRefreshResponseMapper } from "./admin/datasetRefresh/refreshResponseMapper.js";
import { createPlayerRelationshipQueryService } from "../validation/player-relationship-query-service.js";
import { createActiveValidationDatasetRouter } from "../validation/datasetVersion/getActiveValidationDatasetController.js";
import { createDatasetBindingService } from "../validation/datasetVersion/datasetBindingService.js";
import { createGetActiveValidationDatasetService } from "../validation/datasetVersion/getActiveValidationDatasetService.js";
import { createMatchValidationBindingRepository } from "../validation/datasetVersion/matchValidationBindingRepository.js";
import { verifyPassword } from "../security/password-hasher.js";
import { verifyMfaCode } from "../security/mfa-code-hasher.js";
import { createTotpSecretSealer } from "../security/totpSecretSealer.js";
import { createTurnEventsPublisher } from "../events/turnEventsPublisher.js";
import { createTurnStateEventsPublisher } from "../events/turnStateEventsPublisher.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_CANONICAL_PLAYER_DISPLAY_NAME_BY_ID = Object.freeze({
  8478402: "Connor McDavid",
});

/**
 * Return a stable clock abstraction for production or test injection.
 * @param {{ now?: () => Date }} options
 */
function createClock(options = {}) {
  return {
    now: options.now ?? (() => new Date()),
  };
}

/**
 * Parse a positive integer environment value with a stable fallback.
 * @param {string | undefined} rawValue
 * @param {number} fallback
 */
function parsePositiveInteger(rawValue, fallback) {
  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function createDemoPlayerSelectionPolicy({ demoPlayerSelectionEnv, playerAccountModel }) {
  const eligibleAccountIds = new Set(
    demoPlayerSelectionEnv.eligibleAccountIds
      .filter((value) => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim())
  );

  const eligibleUsernames = new Set(
    demoPlayerSelectionEnv.eligibleUsernames
      .filter((value) => typeof value === "string" && value.trim().length > 0)
      .map((value) => value.trim().toLowerCase())
  );

  if (eligibleUsernames.size > 0) {
    for (const account of playerAccountModel.listAll()) {
      const normalizedUsername = String(account.username ?? "").trim().toLowerCase();
      if (normalizedUsername.length > 0 && eligibleUsernames.has(normalizedUsername)) {
        eligibleAccountIds.add(account.accountId);
      }
    }
  }

  return Object.freeze({
    eligibleAccountIds,
    enabled: demoPlayerSelectionEnv.enabled,
    isEligibleAccountId(accountId) {
      if (typeof accountId !== "string" || accountId.trim().length === 0) {
        return false;
      }

      return eligibleAccountIds.has(accountId.trim());
    },
    multiplayerStartPlayerId: demoPlayerSelectionEnv.multiplayerStartPlayerId,
    practiceEndPlayerId: demoPlayerSelectionEnv.practiceEndPlayerId,
    practiceStartPlayerId: demoPlayerSelectionEnv.practiceStartPlayerId,
  });
}

/**
 * Build the Express application with all registration dependencies wired together.
 * @param {{
 *   databasePath?: string,
 *   datasetRefreshFetchImplementation?: typeof fetch,
 *   now?: () => Date,
 *   sleep?: (delayMs: number) => Promise<void>,
 *   securityEventLogger?: ReturnType<typeof createSecurityEventLogger>,
 *   metricCollector?: ReturnType<typeof createRegistrationMetrics>,
 *   testControls?: {
 *     afterGuestStartFailure?: () => void,
 *     authVerifyPasswordImplementation?: (storedHash: string, password: string) => Promise<boolean>,
 *     competitiveLeaderboardResponseDelayMsByView?: Record<string, number>,
 *     competitiveLeaderboardRows?: Array<Record<string, unknown>>,
 *     competitiveLeaderboardTemporaryFailuresRemaining?: number,
 *     competitiveRatingStorageFailuresRemaining?: number,
 *     directMessageHistoryFailuresRemaining?: number,
 *     directMessageModerationUnavailableRemaining?: number,
 *     directMessageStorageFailuresRemaining?: number,
 *     datasetRefreshSource?: {
 *       fetchFailuresRemaining?: number,
 *       forceIntegrityFailure?: boolean,
 *       records?: Array<Record<string, unknown>>
 *     },
 *     failNextCreation?: boolean,
 *     guestCreationFailuresRemaining?: number,
 *     graphFailureModesByGameId?: Record<string, string>,
 *     graphLagBatchIds?: Record<string, boolean> | Set<string> | string[],
 *     initialLobbyConnectFailuresRemaining?: number,
 *     initialGameStartFailuresRemaining?: number,
 *     invalidCompetitiveRatingAccounts?: Record<string, boolean> | Set<string> | string[],
 *     chatHistoryFailuresRemaining?: number,
 *     chatModerationUnavailableRemaining?: number,
 *     lobbyIdSequence?: string[],
 *     profileLoadModeByAccountId?: Record<string, string>,
 *     profileSummaryModeByAccountId?: Record<string, string>,
 *     retryLobbyConnectFailuresRemaining?: number,
 *     retryGameStartFailuresRemaining?: number,
 *     verifyMfaSecretImplementation?: (storedHash: string, value: string) => Promise<boolean>
 *   }
 * }} options
 */
export function createApp(options = {}) {
  const app = express();
  const clock = createClock({ now: options.now });
  const db = createSqliteConnection({
    databasePath:
      options.databasePath ??
      process.env.SQLITE_DB_PATH ??
      path.resolve(__dirname, "../../.data/registration.sqlite"),
  });

  const authPolicy = getAuthPolicy();
  const authTotpConfig = getAuthTotpConfig();
  const datasetRefreshEnv = getDatasetRefreshEnv();
  const demoPlayerSelectionEnv = getDemoPlayerSelectionEnv();
  const joinMatchEnv = getJoinMatchEnv();
  const turnSubmissionEnv = getTurnSubmissionEnv();
  const graphMaintenanceConfig = getGraphMaintenanceConfig();
  const persistRelationshipSnapshotsInSqlite =
    typeof datasetRefreshEnv.persistRelationshipSnapshotsInSqlite === "boolean"
      ? datasetRefreshEnv.persistRelationshipSnapshotsInSqlite
      : graphMaintenanceConfig.neo4jEnabled !== true;
  const datasetRefreshConfig = Object.freeze({
    ...datasetRefreshEnv,
    persistRelationshipSnapshotsInSqlite,
  });
  const directMessagePolicy = createDirectMessageRetentionPolicy({
    dedupeWindowSeconds: parsePositiveInteger(
      process.env.DIRECT_MESSAGES_DEDUPE_WINDOW_SECONDS,
      600,
    ),
    maxMessageLength: parsePositiveInteger(
      process.env.DIRECT_MESSAGES_MAX_MESSAGE_LENGTH,
      500,
    ),
    rateLimitMaxAccepted: parsePositiveInteger(
      process.env.DIRECT_MESSAGES_RATE_LIMIT_MAX_ACCEPTED,
      20,
    ),
    rateLimitWindowSeconds: parsePositiveInteger(
      process.env.DIRECT_MESSAGES_RATE_LIMIT_WINDOW_SECONDS,
      60,
    ),
    retentionDays: parsePositiveInteger(
      process.env.DIRECT_MESSAGES_RETENTION_DAYS,
      365,
    ),
  });
  const securityEventLogger =
    options.securityEventLogger ?? createSecurityEventLogger();
  const authOperationalEventLogger =
    options.authOperationalEventLogger ?? createAuthOperationalEventLogger();
  const metricCollector =
    options.metricCollector ?? createRegistrationMetrics();
  const guestSessionModel = createGuestSessionModel();
  const guestThrottlePolicyModel = createGuestThrottlePolicyModel();
  const guestOperationalEventModel = createGuestOperationalEventModel();
  const competitiveLeaderboardOperationalEventModel =
    createCompetitiveLeaderboardOperationalEventModel();
  const competitiveRatingOperationalEventModel =
    createCompetitiveRatingOperationalEventModel();
  const matchParticipantRatingOperationalEventModel =
    createMatchParticipantRatingOperationalEventModel();
  const matchRatingOperationalEventModel =
    createMatchRatingOperationalEventModel();
  const lobbyRepository = createLobbyRepository();
  const spectateInviteRepository = createSpectateInviteRepository();
  const playerRelationshipRepository = createPlayerRelationshipRepository({
    config: graphMaintenanceConfig,
  });
  const graphMaintenanceObservabilityService =
    createGraphMaintenanceObservabilityService();
  const graphMaintenanceRequestValidator =
    createGraphMaintenanceRequestValidator();
  const canonicalPlayerIdentityResolutionService =
    createCanonicalPlayerIdentityResolutionService();
  const refreshRunRepository = createRefreshRunRepository({ db });
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    db,
    loadCurrentRelationshipSnapshot: () =>
      playerRelationshipRepository.listRelationships(),
    maxDatasetStalenessHours: datasetRefreshConfig.maxDatasetStalenessHours,
    persistRelationshipSnapshots:
      datasetRefreshConfig.persistRelationshipSnapshotsInSqlite,
  });
  const matchValidationBindingRepository =
    createMatchValidationBindingRepository();
  const refreshErrorMapper = createRefreshErrorMapper();
  const refreshResponseMapper = createRefreshResponseMapper();

  const playerAccountModel = createPlayerAccountModel({ db });
  const demoPlayerSelectionPolicy = createDemoPlayerSelectionPolicy({
    demoPlayerSelectionEnv,
    playerAccountModel,
  });
  const playerCompetitiveProfileModel = createPlayerCompetitiveProfileModel({
    db,
  });
  const playerMatchHistoryModel = createPlayerMatchHistoryModel({ db });
  const registeredPlayerAccountModel = createRegisteredPlayerAccountModel({
    db,
  });
  const authenticationAttemptModel = createAuthenticationAttemptModel({ db });
  const authenticatedSessionModel = createAuthenticatedSessionModel({ db });
  const mfaChallengeModel = createMfaChallengeModel({ db });
  const mfaTotpSetupModel = createMfaTotpSetupModel({ db });
  const registrationAttemptWindowModel = createRegistrationAttemptWindowModel({
    db,
  });
  const registrationIdempotencyModel = createRegistrationIdempotencyModel({
    db,
  });
  const totpSecretSealer = createTotpSecretSealer({
    encryptionKey: authTotpConfig.encryptionKey,
  });
  const friendRequestRepository = createFriendRequestRepository({ db });
  const friendshipRepository = createFriendshipRepository({ db });
  const registrationTransactionService = createRegistrationTransactionService({
    authTotpConfig,
    clock,
    db,
    mfaTotpSetupModel,
    playerAccountModel,
    playerCompetitiveProfileModel,
    registrationIdempotencyModel,
    totpSecretSealer,
    testControls: options.testControls,
  });

  const registrationCreateService = createRegistrationCreateService({
    clock,
    hashPasswordImplementation: options.hashPasswordImplementation,
    metricCollector,
    playerAccountModel,
    playerCompetitiveProfileModel,
    registrationIdempotencyModel,
    registrationTransactionService,
    securityEventLogger,
  });

  const registrationThrottleService = createRegistrationThrottleService({
    clock,
    metricCollector,
    registrationAttemptWindowModel,
    securityEventLogger,
  });

  const registrationValidationService = createRegistrationValidationService({
    playerAccountModel,
  });
  const qrCodeRenderer = createQrCodeSvgRenderer();
  const mfaTotpSetupService = createMfaTotpSetupService({
    clock,
    mfaTotpSetupModel,
    qrCodeRenderer,
    totpConfig: authTotpConfig,
    totpSecretSealer,
  });
  const roleAccessService = createRoleAccessService();
  const lockoutPolicyService = createLockoutPolicyService({
    authenticationAttemptModel,
    clock,
    policy: authPolicy,
    registeredPlayerAccountModel,
  });
  const profileCompletenessService = createProfileCompletenessService({
    clock,
    playerCompetitiveProfileModel,
    testControls: options.testControls,
  });
  const sessionReplacementService = createSessionReplacementService({
    authenticatedSessionModel,
    clock,
    logger: authOperationalEventLogger,
    policy: authPolicy,
  });
  const loginService = createLoginService({
    authenticatedSessionModel,
    clock,
    lockoutPolicyService,
    logger: authOperationalEventLogger,
    mfaChallengeModel,
    policy: authPolicy,
    profileCompletenessService,
    registeredPlayerAccountModel,
    roleAccessService,
    sessionReplacementService,
    verifyPasswordImplementation:
      options.testControls?.authVerifyPasswordImplementation ?? verifyPassword,
  });
  const mfaVerificationService = createMfaVerificationService({
    authTotpConfig,
    clock,
    loginService,
    logger: authOperationalEventLogger,
    mfaChallengeModel,
    policy: authPolicy,
    registeredPlayerAccountModel,
    totpSecretSealer,
    verifySecretImplementation:
      options.testControls?.verifyMfaSecretImplementation ?? verifyMfaCode,
  });
  const sessionPresenceService = createSessionPresenceService({
    authenticatedSessionModel,
    clock,
  });
  const sessionValidityGuard = createSessionValidityGuard({
    authenticatedSessionModel,
    roleAccessService,
    sessionPresenceService,
  });
  const profileDataAccessService = createProfileDataAccessService({
    clock,
    playerCompetitiveProfileModel,
    playerMatchHistoryModel,
    testControls: options.testControls,
  });
  const profileErrorStateService = createProfileErrorStateService();
  const profileSessionValidationService = createProfileSessionValidationService(
    {
      authenticatedSessionModel,
      guestSessionModel,
    },
  );
  const profileSummaryService = createProfileSummaryService({
    clock,
    guestSessionModel,
    profileDataAccessService,
  });
  const competitiveLeaderboardPolicy = createCompetitiveLeaderboardPolicy();
  const competitiveLeaderboardRepository =
    createCompetitiveLeaderboardRepository({
      db,
      policy: competitiveLeaderboardPolicy,
      testControls: options.testControls,
    });
  const competitiveLeaderboardService = createCompetitiveLeaderboardService({
    clock,
    operationalEventModel: competitiveLeaderboardOperationalEventModel,
    repository: competitiveLeaderboardRepository,
  });
  const competitiveRatingRequestPolicy = createCompetitiveRatingRequestPolicy({
    authenticatedSessionModel,
    guestSessionModel,
  });
  const competitiveRatingRepository = createCompetitiveRatingRepository({
    clock,
    playerCompetitiveProfileModel,
    testControls: options.testControls,
  });
  const competitiveRatingAccessService = createCompetitiveRatingAccessService();
  const competitiveRatingOperationalEventService =
    createCompetitiveRatingOperationalEventService({
      clock,
      operationalEventModel: competitiveRatingOperationalEventModel,
    });
  const competitiveRatingMatchProjectionService =
    createCompetitiveRatingMatchProjectionService({
      clock,
    });
  const competitiveRatingEnsureService = createCompetitiveRatingEnsureService({
    accessService: competitiveRatingAccessService,
    operationalEventService: competitiveRatingOperationalEventService,
    repository: competitiveRatingRepository,
  });
  const competitiveRatingReadService = createCompetitiveRatingReadService({
    accessService: competitiveRatingAccessService,
    matchProjectionService: competitiveRatingMatchProjectionService,
    operationalEventService: competitiveRatingOperationalEventService,
    repository: competitiveRatingRepository,
  });
  const matchRatingRepository = createMatchRatingRepository({
    clock,
    playerCompetitiveProfileModel,
    testControls: options.testControls,
  });
  const provisionalRatingPolicyService = createProvisionalRatingPolicyService();
  const matchRatingComputationService = createMatchRatingComputationService({
    clock,
    matchRatingRepository,
    provisionalRatingPolicyService,
  });
  const participantRatingStateService = createParticipantRatingStateService({
    clock,
    matchRatingRepository,
    playerCompetitiveProfileModel,
    testControls: options.testControls,
  });
  const matchRatingOperationalEventService =
    createMatchRatingOperationalEventService({
      clock,
      operationalEventModel: matchRatingOperationalEventModel,
    });
  const matchRatingReconciliationService =
    createMatchRatingReconciliationService({
      clock,
      matchRatingRepository,
      operationalEventService: matchRatingOperationalEventService,
    });
  const matchRatingHoldService = createMatchRatingHoldService({
    clock,
    matchRatingRepository,
    operationalEventService: matchRatingOperationalEventService,
    reconciliationService: matchRatingReconciliationService,
  });
  const matchRatingProcessingOrchestrator =
    createMatchRatingProcessingOrchestrator({
      clock,
      matchRatingComputationService,
      matchRatingHoldService,
      matchRatingOperationalEventService,
      matchRatingRepository,
      matchRatingReconciliationService,
      participantRatingStateService,
    });
  const matchRatingOutcomeQueryService = createMatchRatingOutcomeQueryService({
    clock,
    matchRatingRepository,
  });
  const matchRatingRequestPolicy = createMatchRatingRequestPolicy({
    authenticatedSessionModel,
    guestSessionModel,
  });
  const matchRatingOutcomeController = createMatchRatingOutcomeController({
    matchRatingOutcomeQueryService,
    matchRatingProcessingOrchestrator,
    matchRatingRequestPolicy,
  });
  const prematchPowerupLoadoutValidationService =
    createPrematchPowerupLoadoutValidationService({
      clock,
    });
  const prematchPowerupSaveRecoveryService =
    createPrematchPowerupSaveRecoveryService({
      clock,
    });
  const matchStartLoadoutAssignmentService =
    createMatchStartLoadoutAssignmentService({
      clock,
    });
  const prematchPowerupLoadoutService = createPrematchPowerupLoadoutService({
    clock,
    matchStartLoadoutAssignmentService,
    saveRecoveryService: prematchPowerupSaveRecoveryService,
    testControls: options.testControls,
    validationService: prematchPowerupLoadoutValidationService,
  });
  const matchPowerupFeedbackGateway = createMatchPowerupFeedbackGateway();
  const matchPowerupGateway = createMatchPowerupGateway();
  const opponentPowerupUsageGateway = createOpponentPowerupUsageGateway();
  const turnChannel = createTurnChannel();
  const turnAdvanceService = createTurnAdvanceService();
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService,
  });
  const powerupStateVersionService = createPowerupStateVersionService();
  const powerupConflictPolicy = createPowerupConflictPolicy({
    clock,
  });
  const opponentUsageAudienceService = createOpponentUsageAudienceService();
  const opponentUsagePresentationService =
    createOpponentUsagePresentationService();
  const opponentUsageReconnectService = createOpponentUsageReconnectService();
  const opponentUsageReviewService = createOpponentUsageReviewService();
  const powerupFeedbackAudienceService = createPowerupFeedbackAudienceService();
  const powerupHistoryService = createPowerupHistoryService({
    clock,
  });
  const powerupReconnectSyncService = createPowerupReconnectSyncService({
    clock,
    matchPowerupFeedbackGateway,
  });
  const powerupFallbackRecoveryService = createPowerupFallbackRecoveryService({
    clock,
    matchPowerupFeedbackGateway,
  });
  const matchPowerupAvailabilityService = createMatchPowerupAvailabilityService(
    {
      clock,
    },
  );
  const matchPowerupValidationService = createMatchPowerupValidationService({
    clock,
    validateGraphRelationship({ target }) {
      if (target?.graphValid === false) {
        return false;
      }

      if (
        typeof target?.sourcePlayerId === "string" &&
        typeof target?.targetPlayerId === "string"
      ) {
        const graphRelationship =
          playerRelationshipQueryService.queryRelationship({
            playerAId: target.sourcePlayerId,
            playerBId: target.targetPlayerId,
          });
        return graphRelationship.relationshipFound === true;
      }

      return true;
    },
  });
  const matchPowerupResyncService = createMatchPowerupResyncService({
    clock,
  });
  const powerupFeedbackService = createPowerupFeedbackService({
    clock,
    matchPowerupFeedbackGateway,
    powerupFallbackRecoveryService,
    powerupFeedbackAudienceService,
    powerupHistoryService,
    powerupReconnectSyncService,
  });
  const opponentPowerupUsageService = createOpponentPowerupUsageService({
    clock,
    opponentPowerupUsageGateway,
    opponentUsageAudienceService,
    opponentUsagePresentationService,
    opponentUsageReconnectService,
    opponentUsageReviewService,
  });
  let turnTimerService = null;
  const matchPowerupActivationService = createMatchPowerupActivationService({
    blockTargetCatalogResolver() {
      const teamOptions = new Set();
      const yearOptions = new Set();
      const readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE;

      if (
        typeof playerRelationshipRepository.listTeamYearOptions === "function"
      ) {
        const optionResult = playerRelationshipRepository.listTeamYearOptions({
          readMode,
        });
        const hasOptimizedData =
          Array.isArray(optionResult?.teamIds) &&
          optionResult.teamIds.length > 0;

        if (hasOptimizedData) {
          for (const teamId of optionResult.teamIds) {
            if (typeof teamId !== "string" || teamId.trim().length === 0) {
              continue;
            }

            teamOptions.add(
              validationEvidenceService.getTeamDisplayName(teamId) ?? teamId,
            );
          }

          for (const year of optionResult.years ?? []) {
            if (typeof year === "string" && year.trim().length > 0) {
              yearOptions.add(year.trim());
            }
          }

          return {
            teamOptions: [...teamOptions].sort((left, right) =>
              left.localeCompare(right),
            ),
            yearOptions: [...yearOptions].sort(
              (left, right) => Number(right) - Number(left),
            ),
          };
        }
      }

      for (const relationship of playerRelationshipRepository.listRelationships()) {
        const teamId =
          typeof relationship.supportingTeamId === "string" &&
          relationship.supportingTeamId.trim().length > 0
            ? relationship.supportingTeamId.trim()
            : null;
        const seasonLabel =
          typeof relationship.supportingSeasonLabel === "string" &&
          relationship.supportingSeasonLabel.trim().length > 0
            ? relationship.supportingSeasonLabel.trim()
            : null;

        if (teamId) {
          teamOptions.add(
            validationEvidenceService.getTeamDisplayName(teamId) ?? teamId,
          );
        }

        if (seasonLabel) {
          const seasonYears = seasonLabel.match(/\d{4}/gu) ?? [];
          seasonYears.forEach((year) => {
            yearOptions.add(year);
          });
        }
      }

      return {
        teamOptions: [...teamOptions].sort((left, right) =>
          left.localeCompare(right),
        ),
        yearOptions: [...yearOptions].sort(
          (left, right) => Number(right) - Number(left),
        ),
      };
    },
    clock,
    getTurnTimerService: () => turnTimerService,
    listTeamsResolver({ matchId }) {
      const runtimeMatch = matchRuntimeService.getMatch(matchId);
      const currentPlayerId =
        typeof runtimeMatch?.currentPlayerId === "string" &&
        runtimeMatch.currentPlayerId.trim().length > 0
          ? runtimeMatch.currentPlayerId.trim()
          : null;
      if (!currentPlayerId) {
        return null;
      }

      const currentPlayerDisplayName =
        playerIdentityResolutionService.getCanonicalPlayerDisplayName(
          currentPlayerId,
        ) ??
        DEFAULT_CANONICAL_PLAYER_DISPLAY_NAME_BY_ID[currentPlayerId] ??
        currentPlayerId;
      const uniqueTeamSeasonPairsByKey = new Map();

      if (
        typeof playerRelationshipRepository.listTeamSeasonPairsForPlayer ===
        "function"
      ) {
        const teamSeasonPairs =
          playerRelationshipRepository.listTeamSeasonPairsForPlayer({
            playerId: currentPlayerId,
            readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE,
          });
        const hasOptimizedData =
          Array.isArray(teamSeasonPairs) && teamSeasonPairs.length > 0;

        if (hasOptimizedData) {
          for (const teamSeasonPair of teamSeasonPairs) {
            const teamId =
              typeof teamSeasonPair?.teamId === "string" &&
              teamSeasonPair.teamId.trim().length > 0
                ? teamSeasonPair.teamId.trim()
                : null;
            const seasonLabel =
              typeof teamSeasonPair?.seasonLabel === "string" &&
              teamSeasonPair.seasonLabel.trim().length > 0
                ? teamSeasonPair.seasonLabel.trim()
                : null;
            if (!teamId || !seasonLabel) {
              continue;
            }

            const teamSeasonKey = `${teamId}::${seasonLabel}`;
            uniqueTeamSeasonPairsByKey.set(teamSeasonKey, {
              seasonLabel,
              teamDisplayName:
                validationEvidenceService.getTeamDisplayName(teamId),
              teamId,
            });
          }
        } else {
          for (const relationship of playerRelationshipRepository.listRelationships()) {
            if (
              relationship.playerAId !== currentPlayerId &&
              relationship.playerBId !== currentPlayerId
            ) {
              continue;
            }

            const teamId =
              typeof relationship.supportingTeamId === "string" &&
              relationship.supportingTeamId.trim().length > 0
                ? relationship.supportingTeamId.trim()
                : null;
            const seasonLabel =
              typeof relationship.supportingSeasonLabel === "string" &&
              relationship.supportingSeasonLabel.trim().length > 0
                ? relationship.supportingSeasonLabel.trim()
                : null;
            if (!teamId || !seasonLabel) {
              continue;
            }

            const teamSeasonKey = `${teamId}::${seasonLabel}`;
            if (uniqueTeamSeasonPairsByKey.has(teamSeasonKey)) {
              continue;
            }

            uniqueTeamSeasonPairsByKey.set(teamSeasonKey, {
              seasonLabel,
              teamDisplayName:
                validationEvidenceService.getTeamDisplayName(teamId),
              teamId,
            });
          }
        }
      } else {
        for (const relationship of playerRelationshipRepository.listRelationships()) {
          if (
            relationship.playerAId !== currentPlayerId &&
            relationship.playerBId !== currentPlayerId
          ) {
            continue;
          }

          const teamId =
            typeof relationship.supportingTeamId === "string" &&
            relationship.supportingTeamId.trim().length > 0
              ? relationship.supportingTeamId.trim()
              : null;
          const seasonLabel =
            typeof relationship.supportingSeasonLabel === "string" &&
            relationship.supportingSeasonLabel.trim().length > 0
              ? relationship.supportingSeasonLabel.trim()
              : null;
          if (!teamId || !seasonLabel) {
            continue;
          }

          const teamSeasonKey = `${teamId}::${seasonLabel}`;
          if (uniqueTeamSeasonPairsByKey.has(teamSeasonKey)) {
            continue;
          }

          uniqueTeamSeasonPairsByKey.set(teamSeasonKey, {
            seasonLabel,
            teamDisplayName:
              validationEvidenceService.getTeamDisplayName(teamId),
            teamId,
          });
        }
      }

      const teams = [...uniqueTeamSeasonPairsByKey.values()].sort(
        (left, right) => {
          const seasonComparison = right.seasonLabel.localeCompare(
            left.seasonLabel,
          );
          if (seasonComparison !== 0) {
            return seasonComparison;
          }

          const leftTeamId = Number(left.teamId);
          const rightTeamId = Number(right.teamId);
          if (
            Number.isFinite(leftTeamId) &&
            Number.isFinite(rightTeamId) &&
            leftTeamId !== rightTeamId
          ) {
            return rightTeamId - leftTeamId;
          }

          return right.teamId.localeCompare(left.teamId);
        },
      );

      return {
        currentPlayerDisplayName,
        currentPlayerId,
        generatedAt: clock.now().toISOString(),
        teams,
      };
    },
    matchRuntimeService,
    matchPowerupAvailabilityService,
    matchPowerupGateway,
    opponentPowerupUsageService,
    powerupFeedbackService,
    matchPowerupResyncService,
    matchPowerupValidationService,
    powerupConflictPolicy,
    powerupStateVersionService,
    turnChannel,
  });
  const rankedMatchmakingRepository = createRankedMatchmakingRepository({
    connectionQualityByPair:
      options.testControls?.rankedMatchmakingConnectionQualityByPair,
  });
  const rankedMatchmakingRequestPolicy = createRankedMatchmakingRequestPolicy({
    authenticatedSessionModel,
    guestSessionModel,
  });
  const rankedMatchmakingStatusMapper = createRankedMatchmakingStatusMapper();
  const rankedMatchmakingTelemetryService =
    createRankedMatchmakingTelemetryService({
      clock,
    });
  const rankedMatchmakingSelectionService =
    createRankedMatchmakingSelectionService({
      rankedMatchmakingRepository,
    });
  const idempotencyKeyMiddleware = createIdempotencyKeyMiddleware();
  const requireRole = createRequireRole({
    authenticatedSessionModel,
    sessionPresenceService,
  });
  const requireMatchParticipant = createRequireMatchParticipant({
    authenticatedSessionModel,
    guestSessionModel,
    prematchPowerupLoadoutService,
    sessionPresenceService,
  });
  let matchPowerupRequireParticipant = null;
  const prematchPowerupLoadoutController =
    createPrematchPowerupLoadoutController({
      prematchPowerupLoadoutService,
    });
  const matchPowerupController = createMatchPowerupController({
    matchPowerupActivationService,
  });
  const powerupFeedbackController = createPowerupFeedbackController({
    matchPowerupActivationService,
    powerupFeedbackService,
  });
  const opponentPowerupUsageController = createOpponentPowerupUsageController({
    matchPowerupActivationService,
    opponentPowerupUsageService,
  });
  const requireMatchFeedbackAccess = createRequireMatchFeedbackAccess({
    authenticatedSessionModel,
    guestSessionModel,
    matchPowerupActivationService,
    powerupFeedbackService,
    sessionPresenceService,
  });
  const requireOpponentUsageAccess = createRequireOpponentUsageAccess({
    authenticatedSessionModel,
    guestSessionModel,
    matchPowerupActivationService,
    opponentPowerupUsageService,
    sessionPresenceService,
  });
  const publicLobbyAuthGuard = createPublicLobbyAuthGuard({
    authenticatedSessionModel,
    guestSessionModel,
    playerAccountModel,
    sessionPresenceService,
  });
  const sessionAuthMiddleware = createSessionAuthMiddleware({
    authenticatedSessionModel,
    guestSessionModel,
    playerAccountModel,
    sessionPresenceService,
  });
  const privateLobbyAccessGuard = createPrivateLobbyAccessGuard({
    authenticatedSessionModel,
    guestSessionModel,
    playerAccountModel,
    sessionPresenceService,
  });
  const requireLobbyParticipant = createRequireLobbyParticipant({
    authenticatedSessionModel,
    guestSessionModel,
    playerAccountModel,
    lobbyRepository,
  });
  const lobbyRateLimitMiddleware = createLobbyRateLimitMiddleware({
    clock,
  });
  const fallbackLobbyIdService = createLobbyIdService();
  const lobbyIdSequence = [...(options.testControls?.lobbyIdSequence ?? [])];
  const lobbyIdService =
    lobbyIdSequence.length > 0
      ? createLobbyIdService({
          generateValue: () =>
            lobbyIdSequence.shift() ??
            fallbackLobbyIdService.generateUniqueLobbyId({
              exists: () => false,
            }),
        })
      : fallbackLobbyIdService;
  const inviteCodeService = createInviteCodeService({
    baseUrl:
      process.env.PRIVATE_LOBBY_INVITE_BASE_URL ??
      "http://localhost:5173/lobbies",
    clock,
  });
  const friendsEventsPublisher = createFriendsEventsPublisher();
  const lobbyChatRealtimePublisher = createLobbyChatRealtimePublisher();
  const notificationPublisher = createNotificationPublisher();
  const friendRequestNotifier = createFriendRequestNotifier({
    notificationPublisher,
  });
  const spectateInviteNotifier = createSpectateInviteNotifier({
    notificationPublisher,
    testControls: options.testControls,
  });
  const friendsMetrics = createFriendsMetrics();
  const friendsLimitPolicy = createFriendsLimitPolicy();
  const friendsIdempotencyService = createFriendsIdempotencyService({
    clock,
    db,
  });
  const directMessageRepository = createDirectMessageRepository({
    db,
    testControls: options.testControls,
  });
  const sendIdempotencyRepository = createSendIdempotencyRepository({
    db,
  });
  const directMessageModerationRepository =
    createDirectMessageModerationRepository({
      db,
    });
  const directMessageRateLimitService = createDirectMessageRateLimitService({
    clock,
    directMessageRepository,
    policy: directMessagePolicy,
  });
  const directMessageRetentionService = createDirectMessageRetentionService({
    clock,
    directMessageRepository,
    policy: directMessagePolicy,
  });
  const directMessagePermissionService = createDirectMessagePermissionService({
    friendshipRepository,
    playerAccountModel,
  });
  const directMessageModerationService = createDirectMessageModerationService({
    directMessageModerationRepository,
    moderationEnabled:
      String(
        process.env.DIRECT_MESSAGES_MODERATION_ENABLED ?? "true",
      ).toLowerCase() !== "false",
    policy: directMessagePolicy,
    testControls: options.testControls,
  });
  const directMessageBroadcaster = createDirectMessageBroadcaster();
  const directMessageService = createDirectMessageService({
    authenticatedSessionModel,
    clock,
    db,
    directMessageBroadcaster,
    directMessageModerationService,
    directMessagePermissionService,
    directMessageRateLimitService,
    directMessageRepository,
    directMessageRetentionService,
    notificationPublisher,
    policy: directMessagePolicy,
    sessionPresenceService,
    sendIdempotencyRepository,
  });
  const directMessageChannel = createDirectMessageChannel({
    directMessageBroadcaster,
    directMessageService,
  });
  const directMessageAccessGuard = createDirectMessageAccessGuard({
    authenticatedSessionModel,
  });
  const lobbyErrorCatalog = createLobbyErrorCatalog();
  const lobbyEventsPublisher = createLobbyEventsPublisher();
  const lobbyInviteEventsPublisher = createLobbyInviteEventsPublisher();
  const spectateInviteEventsPublisher = createSpectateInviteEventsPublisher();
  const publicLobbyEventsPublisher = createPublicLobbyEventsPublisher();
  const rankedMatchmakingEventPublisher =
    createRankedMatchmakingEventPublisher();
  const rankedMatchmakingRecoveryService =
    createRankedMatchmakingRecoveryService({
      rankedMatchmakingEventPublisher,
      rankedMatchmakingRepository,
      rankedMatchmakingTelemetryService,
    });
  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    clock,
    playerCompetitiveProfileModel,
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService,
    rankedMatchmakingTelemetryService,
    searchConfig: options.testControls?.rankedMatchmakingSearchConfig,
    testControls: options.testControls,
  });
  const rankedMatchmakingController = createRankedMatchmakingController({
    rankedMatchmakingQueueService,
    rankedMatchmakingRequestPolicy,
    rankedMatchmakingStatusMapper,
  });
  const matchmakingAccessControl = createMatchmakingAccessControl({
    authenticatedSessionModel,
    guestSessionModel,
  });
  const concurrentMatchmakingService = createConcurrentMatchmakingService({
    clock,
    testControls: options.testControls,
  });
  const requestController = createRequestController({
    concurrentMatchmakingService,
    matchmakingAccessControl,
  });
  const policyController = createPolicyController({
    concurrentMatchmakingService,
    matchmakingAccessControl,
  });
  const operationalSummaryController = createOperationalSummaryController({
    concurrentMatchmakingService,
    matchmakingAccessControl,
  });
  const retryController = createRetryController({
    concurrentMatchmakingService,
    matchmakingAccessControl,
  });
  const matchChannel = createMatchChannel();
  const operationalSignalRepository = createOperationalSignalRepository({
    clock,
  });
  const operationalSignalEmitter = createOperationalSignalEmitter({
    clock,
    operationalSignalRepository,
  });
  const matchStateOrderingService = createMatchStateOrderingService({
    clock,
  });
  const matchStateBroadcastService = createMatchStateBroadcastService();
  const rapidUpdateBatchDispatcher = createRapidUpdateBatchDispatcher();
  const rejoinResyncService = createRejoinResyncService();
  const outageActionRejectionService = createOutageActionRejectionService();
  const reliabilitySummaryService = createReliabilitySummaryService();
  const canonicalRelationshipValidator = createValidateCanonicalRelationship({
    playerRelationshipQueryService: {
      queryRelationship(options) {
        return playerRelationshipQueryService.queryRelationship(options);
      },
    },
  });
  const actionValidityEvaluator = createActionValidityEvaluator({
    canonicalRelationshipValidator: {
      validateAction({ action }) {
        return action?.canonicalRelationshipValid !== false;
      },
    },
    gameplayRuleValidator: {
      validateAction({ action }) {
        return action?.gameplayRuleValid !== false;
      },
    },
  });
  const conflictResolutionService = createConflictResolutionService();
  const disconnectionTimerPolicyService = createDisconnectionTimerPolicyService(
    {
      clock,
    },
  );
  const realtimeMatchService = createRealtimeMatchService({
    actionValidityEvaluator,
    broadcastService: matchStateBroadcastService,
    clock,
    conflictResolutionService,
    disconnectionTimerPolicyService,
    operationalSignalEmitter,
    operationalSignalRepository,
    orderingService: matchStateOrderingService,
    outageActionRejectionService,
    playerAccountModel,
    rapidUpdateBatchDispatcher,
    rejoinResyncService,
    reliabilitySummaryService,
    validateAuthoritativeAction: {
      validate({ action, match, participantId }) {
        if (action?.gameplayRuleValid === false) {
          return {
            reasonCode: "gameplay_rule_invalid",
            validationStatus: "rejected_invalid",
            valid: false,
          };
        }

        if (!canonicalRelationshipValidator.validate({ action, match })) {
          return {
            reasonCode: "canonical_relationship_invalid",
            validationStatus: "rejected_invalid",
            valid: false,
          };
        }

        if (
          action?.actorParticipantId &&
          action.actorParticipantId !== participantId
        ) {
          return {
            reasonCode: "participant_spoof_detected",
            validationStatus: "rejected_suspicious",
            valid: false,
          };
        }

        if (action?.payload && typeof action.payload !== "object") {
          return {
            reasonCode: "action_payload_invalid",
            validationStatus: "rejected_invalid",
            valid: false,
          };
        }

        if (
          action?.payload?.forceSuspicious === true ||
          Number(action?.timerRemainingMs) < 0
        ) {
          return {
            reasonCode: "suspicious_payload_detected",
            validationStatus: "rejected_suspicious",
            valid: false,
          };
        }

        if (match.state.turnOwnerParticipantId !== participantId) {
          return {
            reasonCode: "turn_not_owned_by_participant",
            validationStatus: "rejected_out_of_turn",
            valid: false,
          };
        }

        return {
          reasonCode: null,
          validationStatus: "accepted",
          valid: true,
        };
      },
    },
  });
  const matchEventPublisher = createMatchEventPublisher();
  const connectionStatePolicy = createConnectionStatePolicy({
    clock,
  });
  const disconnectDiagnosticsRecorder = createDisconnectDiagnosticsRecorder();
  const connectionStatusGateway = createConnectionStatusGateway({
    clock,
    matchEventPublisher,
  });
  const resyncSnapshotGateway = createResyncSnapshotGateway({
    clock,
    matchEventPublisher,
  });
  const timeoutOutcomeGateway = createTimeoutOutcomeGateway({
    matchEventPublisher,
  });
  const timeoutResultPolicy = createTimeoutResultPolicy();
  const turnTimerAuthorityService = createTurnTimerAuthorityService();
  const disconnectDetectionService = createDisconnectDetectionService({
    connectionStatePolicy,
    connectionStatusGateway,
    disconnectDiagnosticsRecorder,
  });
  const reconnectIdentityGuard = createReconnectIdentityGuard();
  const reconnectService = createReconnectService({
    clock,
    connectionStatePolicy,
    connectionStatusGateway,
    disconnectDiagnosticsRecorder,
    realtimeMatchService,
    reconnectIdentityGuard,
    resyncSnapshotGateway,
  });
  const timeoutOutcomeResolver = createTimeoutOutcomeResolver({
    clock,
    connectionStatePolicy,
  });
  const timeoutResultDeliveryService = createTimeoutResultDeliveryService({
    clock,
    timeoutOutcomeGateway,
  });
  const reconnectController = createReconnectController({
    reconnectService,
  });
  const currentMatchController = createCurrentMatchController({
    matchRuntimeService,
  });
  const disconnectDiagnosticsController = createDisconnectDiagnosticsController(
    {
      disconnectDiagnosticsRecorder,
    },
  );
  const subscribeMatchUpdates = createSubscribeMatchUpdates({
    realtimeMatchService,
  });
  const authoritativeAuthz = createAuthoritativeAuthz();
  const authoritativeStateGuard = createAuthoritativeStateGuard();
  const joinFlowLogger = createJoinFlowLogger();
  const turnSubmissionLogger = createTurnSubmissionLogger();
  const spectateInviteRetryPolicy = createSpectateInviteRetryPolicy();
  const spectateInviteMetrics = createSpectateInviteMetrics();
  const chatPolicyService = createChatPolicyService({
    clock,
  });
  const chatRateLimiter = createChatRateLimiter({
    clock,
  });
  const chatIdempotencyStore = createChatIdempotencyStore();
  const chatHistoryService = createChatHistoryService({
    clock,
    testControls: options.testControls,
  });
  const chatModerationAuditStore = createChatModerationAuditStore();
  const chatMetrics = createChatMetrics();
  const chatModerationService = createChatModerationService({
    chatErrorCatalog: createChatError,
    testControls: options.testControls,
  });
  const friendPresenceService = createFriendPresenceService({
    authenticatedSessionModel,
    friendshipRepository,
    playerAccountModel,
    sessionPresenceService,
    testControls: options.testControls,
  });
  const friendsPresenceService = createFriendsPresenceService({
    friendPresenceService,
  });
  const friendRequestExpiryWorker = createFriendRequestExpiryWorker({
    clock,
    friendRequestRepository,
    friendsEventsPublisher,
    friendsMetrics,
  });
  const friendsListService = createFriendsListService({
    authenticatedSessionModel,
    friendRequestExpiryWorker,
    friendRequestRepository,
    friendshipRepository,
    friendsMetrics,
    playerAccountModel,
    sessionPresenceService,
    testControls: options.testControls,
  });
  const friendSearchService = createFriendSearchService({
    playerAccountModel,
    testControls: options.testControls,
  });
  const friendRequestService = createFriendRequestService({
    clock,
    friendRequestExpiryWorker,
    friendRequestNotifier,
    friendRequestRepository,
    friendshipRepository,
    friendsEventsPublisher,
    friendsLimitPolicy,
    friendsMetrics,
    playerAccountModel,
    testControls: options.testControls,
  });
  const friendRequestResponseService = createFriendRequestResponseService({
    clock,
    friendRequestExpiryWorker,
    friendRequestNotifier,
    friendRequestRepository,
    friendshipRepository,
    friendsEventsPublisher,
    friendsLimitPolicy,
    friendsMetrics,
    playerAccountModel,
    testControls: options.testControls,
  });
  const friendRemoveService = createFriendRemoveService({
    clock,
    friendshipRepository,
    friendsEventsPublisher,
    friendsMetrics,
    testControls: options.testControls,
  });
  const inviteDeliveryService = createInviteDeliveryService({
    clock,
    lobbyInviteEventsPublisher,
    lobbyRepository,
    testControls: options.testControls,
  });
  const matchmakingService = createMatchmakingService({
    clock,
    lobbyRepository,
    testControls: options.testControls,
  });
  const lobbyConnectionService = createLobbyConnectionService({
    clock,
    errorCatalog: lobbyErrorCatalog,
    lobbyEventsPublisher,
    lobbyRepository,
    testControls: options.testControls,
  });
  const lobbyCreateService = createLobbyCreateService({
    clock,
    errorCatalog: lobbyErrorCatalog,
    inviteCodeService,
    lobbyEventsPublisher,
    lobbyIdService,
    lobbyRepository,
    playerAccountModel,
    prematchPowerupLoadoutService,
  });
  let lobbyInviteService;
  const lobbyParticipantService = createLobbyParticipantService({
    clock,
    errorCatalog: lobbyErrorCatalog,
    lobbyEventsPublisher,
    lobbyRepository,
  });
  matchPowerupRequireParticipant = createMatchPowerupRequireParticipant({
    authenticatedSessionModel,
    guestSessionModel,
    matchPowerupActivationService,
    matchRuntimeService,
    sessionPresenceService,
  });
  const privateLobbyLifecycleService = createPrivateLobbyLifecycleService({
    clock,
    errorCatalog: lobbyErrorCatalog,
    lobbyConnectionService,
    lobbyEventsPublisher,
    lobbyRepository,
    matchRuntimeService,
  });
  const privateLobbyRematchService = createPrivateLobbyRematchService({
    errorCatalog: lobbyErrorCatalog,
    lobbyConnectionService,
    lobbyRepository,
    matchPowerupActivationService,
    matchRuntimeService,
    prematchPowerupLoadoutService,
  });
  const privateLobbyJoinService = createPrivateLobbyJoinService({
    clock,
    errorCatalog: lobbyErrorCatalog,
    inviteCodeService,
    lobbyConnectionService,
    lobbyRepository,
    prematchPowerupLoadoutService,
  });
  const privateLobbyStateService = createPrivateLobbyStateService({
    errorCatalog: lobbyErrorCatalog,
    lobbyConnectionService,
    lobbyRepository,
    prematchPowerupLoadoutService,
  });
  const privateLobbyPowerupLoadoutService =
    createPrivateLobbyPowerupLoadoutService({
      errorCatalog: lobbyErrorCatalog,
      lobbyConnectionService,
      lobbyRepository,
    });
  const chatSendService = createChatSendService({
    chatHistoryService,
    chatIdempotencyStore,
    chatMetrics,
    chatModerationAuditStore,
    chatModerationService,
    chatPolicyService,
    chatRateLimiter,
    clock,
    lobbyChatRealtimePublisher,
    matchRuntimeService,
    lobbyRepository,
    playerAccountModel,
  });
  const lobbyChatSocket = createLobbyChatSocket({
    chatSendService,
    lobbyChatRealtimePublisher,
  });
  const matchParticipantRatingsRequestPolicy =
    createMatchParticipantRatingsRequestPolicy({
      authenticatedSessionModel,
      guestSessionModel,
      matchRuntimeService,
    });
  const matchParticipantRatingsRepository =
    createMatchParticipantRatingsRepository({
      clock,
      guestSessionModel,
      matchRuntimeService,
      playerAccountModel,
      playerCompetitiveProfileModel,
      testControls: options.testControls,
    });
  const matchParticipantRatingsOperationalEventService =
    createMatchParticipantRatingsOperationalEventService({
      clock,
      operationalEventModel: matchParticipantRatingOperationalEventModel,
    });
  const matchParticipantRatingsVisibilityPolicyService =
    createMatchParticipantRatingsVisibilityPolicyService({
      clock,
    });
  const matchParticipantRatingsResponseMapper =
    createMatchParticipantRatingsResponseMapper();
  const matchParticipantRatingsRetryService =
    createMatchParticipantRatingsRetryService({
      repository: matchParticipantRatingsRepository,
    });
  const matchParticipantRatingsQueryService =
    createMatchParticipantRatingsQueryService({
      clock,
      operationalEventService: matchParticipantRatingsOperationalEventService,
      repository: matchParticipantRatingsRepository,
      responseMapper: matchParticipantRatingsResponseMapper,
      retryService: matchParticipantRatingsRetryService,
      visibilityPolicyService: matchParticipantRatingsVisibilityPolicyService,
    });
  const matchParticipantRatingsController =
    createMatchParticipantRatingsController({
      matchParticipantRatingsQueryService,
      matchParticipantRatingsRequestPolicy,
    });
  const spectateStateFilter = createSpectateStateFilter();
  const spectateRealtimeJoinService = createSpectateRealtimeJoinService({
    clock,
    matchRuntimeService,
    spectateInviteMetrics,
    spectateInviteRepository,
    spectateStateFilter,
    testControls: options.testControls,
  });
  lobbyInviteService = createLobbyInviteService({
    friendPresenceService,
    clock,
    errorCatalog: lobbyErrorCatalog,
    inviteCodeService,
    inviteDeliveryService,
    lobbyEventsPublisher,
    lobbyInviteEventsPublisher,
    lobbyRepository,
    playerAccountModel,
    spectateRealtimeJoinService,
    testControls: options.testControls,
  });
  const liveMatchRbacGuard = createRbacGuard({
    matchRuntimeService,
  });
  const spectateInviteService = createSpectateInviteService({
    clock,
    friendsPresenceService,
    rbacGuard: liveMatchRbacGuard,
    spectateInviteEventsPublisher,
    spectateInviteMetrics,
    spectateInviteNotifier,
    spectateInviteRepository,
    spectateInviteRetryPolicy,
  });
  const spectateInviteQueueWorker = createSpectateInviteQueueWorker({
    clock,
    friendsPresenceService,
    spectateInviteEventsPublisher,
    spectateInviteMetrics,
    spectateInviteNotifier,
    spectateInviteRepository,
  });
  const spectateInviteAcceptanceService = createSpectateInviteAcceptanceService(
    {
      clock,
      matchRuntimeService,
      spectateInviteEventsPublisher,
      spectateInviteMetrics,
      spectateInviteRepository,
      spectateRealtimeJoinService,
    },
  );
  const spectatorInputGuard = createSpectatorInputGuard({
    spectateInviteRepository,
  });
  const joinAttemptService = createJoinAttemptService({
    clock,
    lobbyRepository,
    matchRuntimeService,
    matchmakingService,
    prematchPowerupLoadoutService,
    playerRelationshipRepository,
    publicLobbyEventsPublisher,
    realtimeMatchService,
    testControls: options.testControls,
  });
	  const rankedMatchmakingMatchService = createRankedMatchmakingMatchService({
	    clock,
	    joinAttemptService,
	    lobbyRepository,
	    playerAccountModel,
	  });
  rankedMatchmakingRecoveryService.setMatchAssignmentService(
    rankedMatchmakingMatchService,
  );
  const joinValidationService = createJoinValidationService();
  const joinDeduplicationService = createJoinDeduplicationService();
  const joinPlacementService = createJoinPlacementService({
    clock,
    joinAttemptService,
    joinEnv: joinMatchEnv,
    lobbyRepository,
    matchRuntimeService,
    privateLobbyJoinService,
  });
  const joinMatchController = createJoinMatchController({
    clock,
    joinDeduplicationService,
    joinFlowLogger,
    joinPlacementService,
    joinValidationService,
    matchChannel,
  });
  const publicLobbyCreateService = createPublicLobbyCreateService({
    clock,
    lobbyIdService,
    lobbyRepository,
    prematchPowerupLoadoutService,
    publicLobbyEventsPublisher,
  });
  const publicLobbyStateService = createPublicLobbyStateService({
    clock,
    joinAttemptService,
    lobbyRepository,
  });
  const publicLobbyLeaveService = createPublicLobbyLeaveService({
    clock,
    joinAttemptService,
    lobbyRepository,
    publicLobbyEventsPublisher,
  });
  const lobbyConnectService = createLobbyConnectService({
    errorCatalog: lobbyErrorCatalog,
    lobbyConnectionService,
    lobbyRepository,
  });
  const retryWindowPolicy = createRetryWindowPolicy({ clock });
  const guestOperationalEventService = createGuestOperationalEventService({
    clock,
    guestOperationalEventModel,
  });
  const guestSessionManager = createGuestSessionManager({
    clock,
    guestOperationalEventService,
    guestSessionModel,
    retryWindowPolicy,
    testControls: options.testControls,
  });
  const guestRealtimeIntegrityService = createGuestRealtimeIntegrityService({
    clock,
    testControls: options.testControls,
  });
  const cooldownPolicy = createCooldownPolicy({
    clock,
    guestOperationalEventService,
    guestThrottlePolicyModel,
  });
  const guestStartFlowService = createGuestStartFlowService({
    afterSafeRetryFailure: options.testControls?.afterGuestStartFailure,
    clock,
    guestRealtimeIntegrityService,
    guestSessionManager,
    retryWindowPolicy,
  });
  const guestAuthzGuard = createGuestAuthzGuard();
  const graphIngestionService = createGraphIngestionService({
    clock,
    config: graphMaintenanceConfig,
    graphMaintenanceObservabilityService,
    identityResolutionService: canonicalPlayerIdentityResolutionService,
    playerRelationshipRepository,
    testControls: options.testControls,
  });
  const graphRecoveryService = createGraphRecoveryService({
    clock,
    graphIngestionService,
    graphMaintenanceObservabilityService,
    playerRelationshipRepository,
    testControls: options.testControls,
  });
  const relationshipRecoveryJob = createRelationshipRecoveryJob({
    graphRecoveryService,
  });
  const graphIndexMonitorJob = createGraphIndexMonitorJob({
    graphIngestionService,
  });
  const playerRelationshipQueryService = createPlayerRelationshipQueryService({
    graphIngestionService,
    playerRelationshipRepository,
  });
  const sourceIngestionClient = createSourceIngestionClient({
    config: datasetRefreshEnv,
    fetchImplementation: options.datasetRefreshFetchImplementation,
    testControls: options.testControls,
  });
  const sourceNormalizationService = createSourceNormalizationService();
  const snapshotPruningService = createSnapshotPruningService({
    db,
    clock,
    logger: console,
  });
  const refreshRetryPolicy = createRefreshRetryPolicy({
    maxFetchRetries: datasetRefreshConfig.maxFetchRetries,
  });
  const sourceFailureClassifier = createSourceFailureClassifier();
  const refreshFailureAlertService = createRefreshFailureAlertService({
    clock,
    refreshRunRepository,
  });
  const datasetPublicationService = createDatasetPublicationService({
    clock,
    datasetVersionRepository,
    playerRelationshipRepository,
    refreshFailureAlertService,
  });
  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository,
    testControls: options.testControls,
  });
  const refreshRunAuditService = createRefreshRunAuditService({
    clock,
    datasetVersionRepository,
    refreshRunRepository,
  });
  const datasetRefreshMetricsService = createDatasetRefreshMetricsService({
    maxDatasetStalenessHours: datasetRefreshConfig.maxDatasetStalenessHours,
    publicationTargetMinutes: datasetRefreshConfig.publicationTargetMinutes,
  });
  const datasetBindingService = createDatasetBindingService({
    clock,
    datasetVersionRepository,
    matchValidationBindingRepository,
  });
  const getActiveValidationDatasetService =
    createGetActiveValidationDatasetService({
      datasetBindingService,
    });
  const scheduledDatasetRefreshJob = createRunScheduledDatasetRefreshJob({
    candidateDatasetService,
    datasetPublicationService,
    playerRelationshipRepository,
    refreshFailureAlertService,
    refreshRetryPolicy,
    refreshRunAuditService,
    sourceFailureClassifier,
    sourceIngestionClient,
    sourceNormalizationService,
  });
  const dailySnapshotPruningJob = createDailySnapshotPruningJob({
    snapshotPruningService,
    logger: console,
  });
  const playerIdentityResolutionService = createPlayerIdentityResolutionService(
    {
      playerRelationshipRepository,
    },
  );
  const nhlEvidenceLookupService = createNhlEvidenceLookupService({
    graphIngestionService,
    playerRelationshipRepository,
  });
  const validationEvidenceService = createValidationEvidenceService({
    clock,
  });
  const connectionExplanationRepository =
    createConnectionExplanationRepository();
  const connectionExplanationChannel = createConnectionExplanationChannel();
  const connectionExplanationAccessService =
    createConnectionExplanationAccessService({
      matchRuntimeService,
    });
  const connectionMetadataRepository = createConnectionMetadataRepository();
  const connectionMetadataChannel = createConnectionMetadataChannel();
  const connectionMetadataAccessService = createConnectionMetadataAccessService(
    {
      matchRuntimeService,
    },
  );
  const connectionMetadataService = createConnectionMetadataService({
    clock,
    connectionMetadataAccessService,
    connectionMetadataRepository,
    validationEvidenceService,
  });
  const connectionExplanationService = createConnectionExplanationService({
    clock,
    connectionExplanationAccessService,
    connectionExplanationRepository,
    connectionMetadataService,
  });
  const connectionValidationPublisher = createConnectionValidationPublisher();
  const spectatorChainWs = createSpectatorChainWs();
  const turnEventsPublisher = createTurnEventsPublisher({
    turnChannel,
  });
  const turnStateEventsPublisher = createTurnStateEventsPublisher({
    turnChannel,
  });
  const turnInputService = createTurnInputService();
  turnTimerService = createTurnTimerService({
    clock,
    resolveTurnDurationMilliseconds: ({ matchId }) => {
      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        return null;
      }

      const configuredTurnSeconds = Number(match.turnTimerSeconds);
      if (
        !Number.isInteger(configuredTurnSeconds) ||
        configuredTurnSeconds <= 0
      ) {
        return null;
      }

      return configuredTurnSeconds * 1000;
    },
  });
  const timerService = createTimerService({
    turnTimerService,
  });
  const timeoutEventMapper = createTimeoutEventMapper();
  const timeoutRealtimeService = createTimeoutRealtimeService({
    timeoutEventMapper,
    turnChannel,
  });
  const matchOutcomeProfileSyncService = createMatchOutcomeProfileSyncService({
    clock,
    guestSessionModel,
    lobbyRepository,
    playerAccountModel,
    playerCompetitiveProfileModel,
    playerMatchHistoryModel,
  });
  const timeoutResolutionService = createTimeoutResolutionService({
    clock,
    matchRuntimeService,
    matchOutcomeProfileSyncService,
    timerService,
  });
  const timerResyncService = createTimerResyncService({
    matchRuntimeService,
    timerService,
    timeoutRealtimeService,
    timeoutResolutionService,
  });
  const rateLimitService = createRateLimitService();
  const validationSubmissionRateLimitService = createRateLimitService({
    cooldownMilliseconds: 15_000,
    maxSubmissionsPerWindow: 5,
    windowMilliseconds: 10_000,
  });
  const validationFeedbackService = createValidationFeedbackService();
  const teammateValidationService = createTeammateValidationService({
    nhlEvidenceLookupService,
  });
  const practiceRepository = createPracticeRepository();
  const playerSearchService = createPlayerSearchService({
    playerRelationshipRepository,
  });
  const nhlValidationGateway = createNhlValidationGateway({
    playerIdentityResolutionService,
    playerRelationshipRepository,
    teammateValidationService,
  });
  const challengeGenerationPolicy = createChallengeGenerationPolicy({
    clock,
    demoPlayerSelection: demoPlayerSelectionPolicy,
    nhlValidationGateway,
  });
  const rejectionPayloadBuilder = createRejectionPayloadBuilder();
  const rejectionEvaluationService = createRejectionEvaluationService({
    rejectionPayloadBuilder,
  });
  const chainProgressService = createChainProgressService();
  const completionResultService = createCompletionResultService();
  const submissionOutcomeTimingService = createSubmissionOutcomeTimingService({
    clock,
  });
  const startPracticeAttemptService = createStartPracticeAttemptService({
    challengeGenerationPolicy,
    clock,
    nhlValidationGateway,
    practiceRepository,
  });
  const submitConnectionService = createSubmitConnectionService({
    chainProgressService,
    clock,
    completionResultService,
    nhlValidationGateway,
    practiceRepository,
    rejectionEvaluationService,
    sleep: options.sleep,
    submissionOutcomeTimingService,
  });
  const fullConnectionPathService = createFullConnectionPathService({
    clock,
    nhlValidationGateway,
    practiceRepository,
  });
  const searchPracticePlayersService = createSearchPracticePlayersService({
    playerSearchService,
    practiceRepository,
  });
  const exitPracticeAttemptService = createExitPracticeAttemptService({
    clock,
    practiceRepository,
  });
  const giveUpPracticeAttemptService = createGiveUpPracticeAttemptService({
    clock,
    completionResultService,
    nhlValidationGateway,
    practiceRepository,
  });
  const turnDuplicateService = createTurnDuplicateService();
  const chainService = createChainService();
  const chainSnapshotService = createChainSnapshotService({
    clock,
    connectionExplanationService,
    connectionMetadataService,
    matchRuntimeService,
    playerRelationshipRepository,
  });
  const chainEventMapper = createChainEventMapper();
  const chainRealtimeService = createChainRealtimeService({
    chainEventMapper,
    chainSnapshotService,
    turnChannel,
  });
  const chainResyncService = createChainResyncService({
    chainRealtimeService,
    chainSnapshotService,
  });
  const turnAvailabilityService = createTurnAvailabilityService({
    alertThresholdSeconds: turnSubmissionEnv.validationUnavailableAlertSeconds,
    logger: turnSubmissionLogger,
  });
  const submissionOperationalSignalsService = createOperationalSignalsService();
  const playerSubmissionValidationService =
    createPlayerSubmissionValidationService({
      clock,
      matchRuntimeService,
      operationalSignalsService: submissionOperationalSignalsService,
      turnAvailabilityService,
    });
  const validationLatencyMetricsService =
    createValidationLatencyMetricsService();
  const matchTurnStateService = createMatchTurnStateService({
    clock,
    lobbyRepository,
    matchRuntimeService,
    playerAccountModel,
    playerRelationshipRepository,
    turnStateEventsPublisher,
    turnTimerService,
  });
  const spectatorChainPolicy = createSpectatorChainPolicy();
  const spectatorChainMetrics = createSpectatorChainMetrics();
  const spectatorChainRetryPolicy = createSpectatorChainRetryPolicy();
  const spectatorChainSnapshotService = createSpectatorChainSnapshotService({
    chainSnapshotService,
    matchRuntimeService,
    playerRelationshipRepository,
    spectatorChainPolicy,
  });
  const spectatorChainResyncService = createSpectatorChainResyncService({
    clock,
    spectatorChainMetrics,
    spectatorChainSnapshotService,
    spectatorChainWs,
  });
  const spectatorChainUpdatePublisher = {
    publishAcceptedUpdate({ matchId }) {
      const startedAt = clock.now().getTime();
      const snapshot = spectatorChainSnapshotService.getSnapshot({
        matchId,
      });
      if (
        snapshot.visibilityStatus !== "available" ||
        !Array.isArray(snapshot.entries)
      ) {
        return null;
      }

      const entry = snapshot.entries.at(-1) ?? null;
      if (!entry || entry.entryIndex === 0) {
        return null;
      }

      spectatorChainMetrics.recordUpdateDuration({
        durationMs: clock.now().getTime() - startedAt,
        entryIndex: entry.entryIndex,
        matchId,
      });

      return spectatorChainWs.publishChainUpdate({
        matchId,
        payload: {
          entry,
          matchId,
        },
      });
    },
  };
  const connectionValidationService = createConnectionValidationService({
    chainService,
    chainRealtimeService,
    clock,
    connectionExplanationChannel,
    connectionExplanationService,
    connectionMetadataChannel,
    connectionMetadataService,
    connectionValidationPublisher,
    matchRuntimeService,
    nhlEvidenceLookupService,
    observabilityLogger: turnSubmissionLogger,
    playerSubmissionValidationService,
    playerIdentityResolutionService,
    spectatorChainUpdatePublisher,
    submissionRateLimitService: validationSubmissionRateLimitService,
    teammateValidationService,
    turnAvailabilityService,
    turnChannel,
    turnDuplicateService,
    turnInputService,
    timeoutRealtimeService,
    timeoutResolutionService,
    timerService,
    validationEvidenceService,
    validationLatencyMetricsService,
  });
  const conflictPrecedencePolicy = createConflictPrecedencePolicy();
  const conflictResolutionStore = createConflictResolutionStore();
  const submissionFeedbackPublisher = createSubmissionFeedbackPublisher();
  const canonicalPlayerResolver = createCanonicalPlayerResolver({
    playerIdentityResolutionService,
    testControls: options.testControls,
  });
  const usedPlayerReservationStore = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy,
    conflictResolutionStore,
    testControls: options.testControls,
  });
  const dependencyPolicyService = createDependencyPolicyService({
    clock,
    canonicalPlayerResolver,
    usedPlayerReservationStore,
  });
  const unavailableGuidanceService = createUnavailableGuidanceService();
  const submissionLatencyMetricsService =
    createSubmissionLatencyMetricsService();
  const matchProgressSnapshotService = createMatchProgressSnapshotService();
  const submissionValidationService = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver,
    connectionValidationService,
    dependencyPolicyService,
    matchRuntimeService,
    playerSubmissionValidationService,
    submissionFeedbackPublisher,
    submissionLatencyMetricsService,
    turnChannel,
    turnInputService,
    unavailableGuidanceService,
    usedPlayerReservationStore,
  });
  const turnGuessService = createTurnGuessService({
    clock,
    connectionValidationService,
    observabilityLogger: turnSubmissionLogger,
    rateLimitService,
    timeoutRealtimeService,
    timeoutResolutionService,
    turnEventsPublisher,
    turnTimerService,
    validationDelayMillisecondsResolver: () =>
      Number(options.testControls?.turnGuessValidationDelayMilliseconds ?? 0),
    validationFeedbackService,
  });
  const privateLobbyStartService = createPrivateLobbyStartService({
    clock,
    demoPlayerSelection: demoPlayerSelectionPolicy,
    errorCatalog: lobbyErrorCatalog,
    lobbyConnectionService,
    lobbyEventsPublisher,
    lobbyRepository,
    matchPowerupActivationService,
    matchRuntimeService,
    realtimeMatchService,
    prematchPowerupLoadoutService,
    playerRelationshipRepository,
    timerService,
    timeoutResolutionService,
    usedPlayerReservationStore,
  });
  const matchSubmissionAuthGuard = createMatchSubmissionAuthGuard({
    authenticatedSessionModel,
    guestSessionModel,
    matchRuntimeService,
    sessionPresenceService,
    spectatorInputGuard,
  });
  const submissionSessionAuth = createSubmissionSessionAuth({
    authenticatedSessionModel,
    guestSessionModel,
    matchRuntimeService,
  });
  const uc44SubmissionAuthGuard = createUc44SubmissionAuthGuard({
    authenticatedSessionModel,
    guestSessionModel,
    matchRuntimeService,
    sessionPresenceService,
  });
  const uc44SignalAccessGuard = createUc44SignalAccessGuard({
    matchRuntimeService,
  });
  const requirePracticeAccess = createRequirePracticeAccess({
    authenticatedSessionModel,
    guestSessionModel,
    sessionPresenceService,
  });
  const timeoutAuthz = createTimeoutAuthz({
    authenticatedSessionModel,
    guestSessionModel,
    matchRuntimeService,
  });
  const spectatorAccessGuard = createSpectatorAccessGuard({
    authenticatedSessionModel,
    guestSessionModel,
    spectateInviteRepository,
  });
  const requireSession = createRequireSession({
    matchSubmissionAuthGuard,
  });
  const matchSessionGuard = createMatchSessionGuard({
    authenticatedSessionModel,
    guestSessionModel,
    realtimeMatchService,
    sessionPresenceService,
  });
  const submissionPostController = createPostSubmission({
    submissionValidationService,
    timeoutRealtimeService,
    timeoutResolutionService,
    turnTimerService,
  });
  const submissionCancelController = createCancelSubmission({
    submissionValidationService,
  });
  const submissionDependencyEvaluationController =
    createGetDependencyEvaluation({
      dependencyPolicyService,
    });
  const turnGuessesController = createTurnGuessesController({
    turnGuessService,
  });
  const turnDisambiguateController = createTurnDisambiguateController({
    connectionValidationService,
  });
  const startSinglePlayerPracticeHandler =
    createStartSinglePlayerPracticeHandler({
      startPracticeAttemptService,
    });
  const getSinglePlayerPracticeStateHandler =
    createGetSinglePlayerPracticeStateHandler({
      nhlValidationGateway,
      practiceRepository,
    });
  const getSinglePlayerPracticeFullPathHandler =
    createGetSinglePlayerPracticeFullPathHandler({
      fullConnectionPathService,
    });
  const searchSinglePlayerPlayersHandler =
    createSearchSinglePlayerPlayersHandler({
      searchPracticePlayersService,
    });
  const submitSinglePlayerConnectionHandler =
    createSubmitSinglePlayerConnectionHandler({
      submitConnectionService,
    });
  const closeSinglePlayerPracticeFullPathHandler =
    createCloseSinglePlayerPracticeFullPathHandler({
      fullConnectionPathService,
    });
  const exitSinglePlayerPracticeHandler = createExitSinglePlayerPracticeHandler(
    {
      exitPracticeAttemptService,
    },
  );
  const giveUpSinglePlayerPracticeHandler =
    createGiveUpSinglePlayerPracticeHandler({
      giveUpPracticeAttemptService,
    });
  const submissionRetryController = createSubmissionRetryController({
    playerSubmissionValidationService,
  });
  const operationalSignalsController = createOperationalSignalsController({
    playerSubmissionValidationService,
  });
  const evidenceReferenceController = createEvidenceReferenceController({
    connectionValidationService,
  });
  const matchTurnStateController = createMatchTurnStateController({
    matchTurnStateService,
  });
  const spectatorTurnStateController = createSpectatorTurnStateController({
    matchTurnStateService,
  });
  const spectatorChainHttpController = createSpectatorChainHttpController({
    spectatorChainSnapshotService,
  });
  const spectatorChainEvidenceController =
    createSpectatorChainEvidenceController({
      spectatorChainSnapshotService,
    });
  const spectatorPowerupFeedController = createSpectatorPowerupFeedController({
    matchRuntimeService,
    opponentPowerupUsageService,
    powerupFeedbackService,
  });
  const matchPlayerSearchController = createMatchPlayerSearchController({
    matchTurnStateService,
  });
  const joinMatchSessionController = createJoinMatchSessionController({
    playerSubmissionValidationService,
    realtimeMatchService,
  });
  const postMatchActionController = createPostMatchActionController({
    realtimeMatchService,
  });
  const getSuspiciousAuditSummaryController =
    createGetSuspiciousAuditSummaryController({
      realtimeMatchService,
    });
  const getSuspiciousAuditFeedController =
    createGetSuspiciousAuditFeedController({
      realtimeMatchService,
    });
  const getOperationalSignalsController = createGetOperationalSignalsController(
    {
      operationalSignalRepository,
    },
  );
  const getReliabilitySummaryController = createGetReliabilitySummaryController(
    {
      realtimeMatchService,
    },
  );
  const connectionMetadataHistoryApi = createConnectionMetadataHistoryApi({
    connectionMetadataService,
  });
  const connectionMetadataContextsApi = createConnectionMetadataContextsApi({
    connectionMetadataService,
  });
  const connectionExplanationHistoryApi = createConnectionExplanationHistoryApi(
    {
      connectionExplanationService,
    },
  );
  const connectionExplanationSupportingRecordsApi =
    createConnectionExplanationSupportingRecordsApi({
      connectionExplanationService,
    });

  app.use(express.json());
  app.use(
    "/api/admin/dataset-refresh",
    createDatasetRefreshAdminRouter({
      getDailyRefreshRunStatusHandlerOptions: {
        datasetPublicationService,
        datasetRefreshMetricsService,
        refreshErrorMapper,
        refreshResponseMapper,
        refreshRunAuditService,
      },
      startDailyRefreshRunHandlerOptions: {
        refreshErrorMapper,
        refreshResponseMapper,
        refreshRunAuditService,
        scheduledDatasetRefreshJob,
      },
    }),
  );
  app.use(
    "/api/admin/graph-ingestion",
    createGraphIngestionRouter({
      graphIngestionService,
      graphMaintenanceRequestValidator,
      relationshipRecoveryJob,
    }),
  );
  app.use(
    "/api/auth",
    createAuthRouter({
      loginService,
      mfaTotpSetupService,
      mfaVerificationService,
      sessionValidityGuard,
    }),
  );
  app.use(
    "/api/guest",
    createGuestSessionRouter({
      cooldownPolicy,
      guestAuthzGuard,
      guestOperationalEventService,
      guestRealtimeIntegrityService,
      guestSessionManager,
      guestStartFlowService,
    }),
  );
  app.use(
    "/api/profile",
    createProfileRouter({
      profileErrorStateService,
      profileSessionValidationService,
      profileSummaryService,
    }),
  );
  app.use(
    "/api",
    createPracticeRouter({
      closeSinglePlayerPracticeFullPathHandler,
      exitSinglePlayerPracticeHandler,
      giveUpSinglePlayerPracticeHandler,
      getSinglePlayerPracticeFullPathHandler,
      getSinglePlayerPracticeStateHandler,
      requirePracticeAccess,
      searchSinglePlayerPlayersHandler,
      startSinglePlayerPracticeHandler,
      submitSinglePlayerConnectionHandler,
    }),
  );
  app.use(
    "/api/competitive-rating",
    createCompetitiveRatingRouter({
      competitiveRatingAccessService,
      competitiveRatingEnsureService,
      competitiveRatingReadService,
      competitiveRatingRequestPolicy,
    }),
  );
  app.use(
    "/api",
    createMatchRatingOutcomeRoutes({
      matchRatingOutcomeController,
    }),
  );
  app.use(
    "/api/leaderboards",
    createCompetitiveLeaderboardController({
      authenticatedSessionModel,
      competitiveLeaderboardPolicy,
      competitiveLeaderboardService,
      guestSessionModel,
      sessionPresenceService,
    }),
  );
  app.use(
    "/api",
    createPrematchPowerupLoadoutRouter({
      prematchPowerupLoadoutController,
      requireMatchParticipant,
    }),
  );
  app.use(
    "/api",
    createMatchPowerupRoutes({
      matchPowerupController,
      matchPowerupRequireParticipant,
    }),
  );
  app.use(
    "/api",
    createPowerupFeedbackRoutes({
      powerupFeedbackController,
      requireMatchFeedbackAccess,
    }),
  );
  app.use(
    "/api",
    createOpponentPowerupUsageRoutes({
      opponentPowerupUsageController,
      requireOpponentUsageAccess,
    }),
  );
  app.use(
    "/api",
    createJoinMatchRouter({
      joinMatchController,
      sessionAuthMiddleware,
    }),
  );
  app.use(
    "/api",
    createDirectMessagesRouter({
      directMessageAccessGuard,
      directMessageModerationService,
      directMessageService,
    }),
  );
  app.use(
    "/api",
    createFriendsRouter({
      friendRemoveService,
      friendRequestResponseService,
      friendRequestService,
      friendSearchService,
      friendsIdempotencyService,
      friendsListService,
      requireRole,
    }),
  );
  app.use(
    "/api",
    createRankedMatchmakingRouter({
      rankedMatchmakingController,
    }),
  );
  app.use(
    "/api",
    createMatchmakingRouter({
      operationalSummaryController,
      policyController,
      requestController,
      retryController,
    }),
  );
  app.use(
    "/api",
    createPublicLobbyRouter({
      idempotencyKeyMiddleware,
      publicLobbyCreateService,
      joinAttemptService,
      publicLobbyLeaveService,
      publicLobbyStateService,
      lobbyRateLimitMiddleware,
      publicLobbyAuthGuard,
    }),
  );
  app.use(
    "/api",
    createLobbyInviteRouter({
      lobbyInviteService,
      lobbyRateLimitMiddleware,
      requireRole,
    }),
  );
  app.use(
    "/api",
    createSpectateInviteRouter({
      requireRole,
      spectateInviteAcceptanceService,
      spectateInviteService,
    }),
  );
  app.use(
    "/api",
    createPrivateLobbyRouter({
      idempotencyKeyMiddleware,
      lobbyConnectService,
      lobbyCreateService,
      lobbyInviteService,
      privateLobbyLifecycleService,
      privateLobbyAccessGuard,
      privateLobbyJoinService,
      privateLobbyRematchService,
      privateLobbyPowerupLoadoutService,
      privateLobbyStartService,
      privateLobbyStateService,
      lobbyRateLimitMiddleware,
      requireRole,
    }),
  );
  app.use(
    "/api",
    createLobbyChatRouter({
      chatSendService,
      requireLobbyParticipant,
    }),
  );
  app.use(
    "/api/internal/validation",
    createValidationRelationshipRouter({
      graphMaintenanceRequestValidator,
      playerRelationshipQueryService,
    }),
  );
  app.use(
    "/api/internal/validation",
    createActiveValidationDatasetRouter({
      getActiveValidationDatasetService,
      refreshResponseMapper,
    }),
  );
  app.use(
    "/api/matches",
    createMatchRouter({
      authoritativeAuthz,
      authoritativeStateGuard,
      chainResyncService,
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
      sessionAuth: submissionSessionAuth,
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
      uc44SubmissionAuthGuard,
    }),
  );
  app.use(
    "/api/players",
    createRegistrationRouter({
      clock,
      metricCollector,
      registrationCreateService,
      registrationThrottleService,
      registrationValidationService,
      securityEventLogger,
    }),
  );
  app.use(errorHandler);

  app.locals.registrationContext = {
    clock,
    db,
    metricCollector,
    models: {
      mfaTotpSetupModel,
      playerAccountModel,
      playerCompetitiveProfileModel,
      registrationAttemptWindowModel,
      registrationIdempotencyModel,
    },
    securityEventLogger,
  };
  app.locals.profileContext = {
    clock,
    models: {
      playerCompetitiveProfileModel,
      playerMatchHistoryModel,
    },
    services: {
      profileDataAccessService,
      profileErrorStateService,
      profileSessionValidationService,
      profileSummaryService,
    },
  };
  app.locals.competitiveRatingContext = {
    clock,
    models: {
      competitiveRatingOperationalEventModel,
      playerCompetitiveProfileModel,
    },
    repositories: {
      competitiveRatingRepository,
    },
    services: {
      competitiveRatingAccessService,
      competitiveRatingEnsureService,
      competitiveRatingMatchProjectionService,
      competitiveRatingOperationalEventService,
      competitiveRatingReadService,
      competitiveRatingRequestPolicy,
    },
  };
  app.locals.matchRatingContext = {
    clock,
    models: {
      matchRatingOperationalEventModel,
      playerCompetitiveProfileModel,
    },
    repositories: {
      matchRatingRepository,
    },
    services: {
      matchRatingComputationService,
      matchRatingHoldService,
      matchRatingOperationalEventService,
      matchRatingOutcomeQueryService,
      matchRatingProcessingOrchestrator,
      matchRatingReconciliationService,
      matchRatingRequestPolicy,
      participantRatingStateService,
      provisionalRatingPolicyService,
    },
  };
  app.locals.matchParticipantRatingsContext = {
    clock,
    models: {
      matchParticipantRatingOperationalEventModel,
    },
    repositories: {
      matchParticipantRatingsRepository,
    },
    services: {
      matchParticipantRatingsOperationalEventService,
      matchParticipantRatingsQueryService,
      matchParticipantRatingsRequestPolicy,
      matchParticipantRatingsResponseMapper,
      matchParticipantRatingsRetryService,
      matchParticipantRatingsVisibilityPolicyService,
    },
  };
  app.locals.prematchContext = {
    clock,
    services: {
      matchStartLoadoutAssignmentService,
      prematchPowerupLoadoutService,
      prematchPowerupLoadoutValidationService,
      prematchPowerupSaveRecoveryService,
    },
  };
  app.locals.matchPowerupContext = {
    clock,
    realtime: {
      matchPowerupFeedbackGateway,
      matchPowerupGateway,
      opponentPowerupUsageGateway,
    },
    services: {
      matchPowerupActivationService,
      matchPowerupAvailabilityService,
      matchPowerupResyncService,
      matchPowerupValidationService,
      opponentPowerupUsageService,
      opponentUsageAudienceService,
      opponentUsagePresentationService,
      opponentUsageReconnectService,
      opponentUsageReviewService,
      powerupFallbackRecoveryService,
      powerupFeedbackAudienceService,
      powerupFeedbackService,
      powerupHistoryService,
      powerupConflictPolicy,
      powerupReconnectSyncService,
      powerupStateVersionService,
    },
  };
  app.locals.rankedMatchmakingContext = {
    clock,
    realtime: {
      rankedMatchmakingEventPublisher,
    },
    repositories: {
      rankedMatchmakingRepository,
    },
    services: {
      rankedMatchmakingQueueService,
      rankedMatchmakingRecoveryService,
      rankedMatchmakingRequestPolicy,
      rankedMatchmakingSelectionService,
      rankedMatchmakingStatusMapper,
      rankedMatchmakingTelemetryService,
    },
  };
  app.locals.concurrentMatchmakingContext = {
    clock,
    controls: {
      setCapacityControlled() {
        return concurrentMatchmakingService.setAvailabilityMode(
          "capacity_controlled",
          MATCHMAKING_TRIGGER_TYPE.UTILIZATION_THRESHOLD,
        );
      },
      setUnavailable() {
        return concurrentMatchmakingService.setAvailabilityMode(
          "unavailable",
          MATCHMAKING_TRIGGER_TYPE.SERVICE_OUTAGE,
        );
      },
      setAvailable() {
        return concurrentMatchmakingService.setAvailabilityMode("available");
      },
    },
    services: {
      concurrentMatchmakingService,
      matchmakingAccessControl,
    },
  };
  app.locals.notificationContext = {
    realtime: {
      notificationPublisher,
    },
  };
  app.locals.competitiveLeaderboardContext = {
    clock,
    models: {
      competitiveLeaderboardOperationalEventModel,
    },
    policies: {
      competitiveLeaderboardPolicy,
    },
    repositories: {
      competitiveLeaderboardRepository,
    },
    services: {
      competitiveLeaderboardService,
    },
  };
  app.locals.authContext = {
    clock,
    logger: authOperationalEventLogger,
    models: {
      authenticatedSessionModel,
      authenticationAttemptModel,
      mfaChallengeModel,
      registeredPlayerAccountModel,
    },
    policy: authPolicy,
    services: {
      lockoutPolicyService,
      loginService,
      mfaTotpSetupService,
      mfaVerificationService,
      profileCompletenessService,
      roleAccessService,
      sessionReplacementService,
      sessionValidityGuard,
    },
  };
  app.locals.guestContext = {
    clock,
    models: {
      guestOperationalEventModel,
      guestSessionModel,
      guestThrottlePolicyModel,
    },
    services: {
      cooldownPolicy,
      guestOperationalEventService,
      guestRealtimeIntegrityService,
      guestSessionManager,
      guestStartFlowService,
      retryWindowPolicy,
    },
    testControls: options.testControls,
  };
  app.locals.joinMatchContext = {
    config: joinMatchEnv,
    observability: {
      joinFlowLogger,
    },
    realtime: {
      matchChannel,
    },
    services: {
      joinDeduplicationService,
      joinPlacementService,
      joinValidationService,
      sessionAuthMiddleware,
    },
  };
  app.locals.realtimeMatchContext = {
    clock,
    realtime: {
      matchStateBroadcastService,
      subscribeMatchUpdates,
    },
    repositories: {
      operationalSignalRepository,
    },
    services: {
      actionValidityEvaluator,
      conflictResolutionService,
      disconnectionTimerPolicyService,
      matchSessionGuard,
      matchStateOrderingService,
      operationalSignalEmitter,
      outageActionRejectionService,
      rapidUpdateBatchDispatcher,
      realtimeMatchService,
      rejoinResyncService,
      reliabilitySummaryService,
    },
  };
  app.locals.disconnectHandlingContext = {
    clock,
    realtime: {
      connectionStatusGateway,
      matchEventPublisher,
      resyncSnapshotGateway,
      timeoutOutcomeGateway,
    },
    services: {
      connectionStatePolicy,
      disconnectDetectionService,
      disconnectDiagnosticsRecorder,
      reconnectIdentityGuard,
      reconnectService,
      timeoutOutcomeResolver,
      timeoutResultDeliveryService,
      timeoutResultPolicy,
      turnTimerAuthorityService,
    },
  };
  app.locals.lobbyContext = {
    clock,
    realtime: {
      lobbyChatRealtimePublisher,
      lobbyChatSocket,
      lobbyInviteEventsPublisher,
      lobbyEventsPublisher,
      publicLobbyEventsPublisher,
    },
    services: {
      chatHistoryService,
      chatIdempotencyStore,
      chatMetrics,
      chatModerationAuditStore,
      chatModerationService,
      chatPolicyService,
      chatRateLimiter,
      chatSendService,
      friendPresenceService,
      idempotencyKeyMiddleware,
      inviteDeliveryService,
      inviteCodeService,
      joinAttemptService,
      lobbyConnectService,
      lobbyConnectionService,
      lobbyCreateService,
      lobbyErrorCatalog,
      lobbyIdService,
      lobbyInviteService,
      matchmakingService,
      lobbyParticipantService,
      privateLobbyLifecycleService,
      privateLobbyRematchService,
      privateLobbyPowerupLoadoutService,
      privateLobbyStartService,
      privateLobbyStateService,
      lobbyRateLimitMiddleware,
      lobbyRepository,
      requireLobbyParticipant,
      privateLobbyAccessGuard,
      privateLobbyJoinService,
      publicLobbyAuthGuard,
      publicLobbyCreateService,
      publicLobbyLeaveService,
      publicLobbyStateService,
      requireRole,
    },
  };
  app.locals.spectateContext = {
    authorization: {
      rbacGuard: liveMatchRbacGuard,
      spectatorAccessGuard,
    },
    clock,
    notifications: {
      spectateInviteNotifier,
    },
    realtime: {
      spectatorChainWs,
      spectateInviteEventsPublisher,
    },
    repositories: {
      spectateInviteRepository,
    },
    services: {
      friendsPresenceService,
      spectateInviteAcceptanceService,
      spectateInviteMetrics,
      spectateInviteQueueWorker,
      spectateInviteRetryPolicy,
      spectateInviteService,
      spectateRealtimeJoinService,
      spectateStateFilter,
      spectatorChainMetrics,
      spectatorChainPolicy,
      spectatorChainResyncService,
      spectatorChainRetryPolicy,
      spectatorChainSnapshotService,
      spectatorChainUpdatePublisher,
      spectatorInputGuard,
    },
  };
  app.locals.friendsContext = {
    clock,
    notifications: {
      friendRequestNotifier,
    },
    realtime: {
      friendsEventsPublisher,
    },
    repositories: {
      friendRequestRepository,
      friendshipRepository,
    },
    services: {
      friendRemoveService,
      friendRequestExpiryWorker,
      friendRequestResponseService,
      friendRequestService,
      friendSearchService,
      friendsIdempotencyService,
      friendsLimitPolicy,
      friendsListService,
      friendsMetrics,
    },
  };
  app.locals.directMessagesContext = {
    access: {
      directMessageAccessGuard,
    },
    clock,
    policy: directMessagePolicy,
    realtime: {
      directMessageBroadcaster,
      directMessageChannel,
    },
    repositories: {
      directMessageModerationRepository,
      directMessageRepository,
      sendIdempotencyRepository,
    },
    services: {
      directMessageModerationService,
      directMessagePermissionService,
      directMessageRateLimitService,
      directMessageRetentionService,
      directMessageService,
    },
  };
  app.locals.graphContext = {
    config: graphMaintenanceConfig,
    jobs: {
      graphIndexMonitorJob,
      relationshipRecoveryJob,
    },
    observability: graphMaintenanceObservabilityService,
    repository: playerRelationshipRepository,
    services: {
      canonicalPlayerIdentityResolutionService,
      graphIngestionService,
      graphMaintenanceRequestValidator,
      graphRecoveryService,
      playerRelationshipQueryService,
    },
  };
  app.locals.datasetRefreshContext = {
    config: datasetRefreshConfig,
    jobs: {
      dailySnapshotPruningJob,
      scheduledDatasetRefreshJob,
    },
    repositories: {
      datasetVersionRepository,
      matchValidationBindingRepository,
      refreshRunRepository,
    },
    services: {
      candidateDatasetService,
      datasetBindingService,
      datasetPublicationService,
      datasetRefreshMetricsService,
      getActiveValidationDatasetService,
      refreshFailureAlertService,
      refreshRetryPolicy,
      refreshRunAuditService,
      snapshotPruningService,
      sourceFailureClassifier,
      sourceIngestionClient,
      sourceNormalizationService,
    },
  };
  app.locals.validationContext = {
    config: {
      turnSubmissionEnv,
    },
    clock,
    observability: {
      turnSubmissionLogger,
    },
    realtime: {
      chainRealtimeService,
      connectionExplanationChannel,
      connectionMetadataChannel,
      connectionValidationPublisher,
      submissionFeedbackPublisher,
      spectatorChainWs,
      turnChannel,
      turnEventsPublisher,
      turnStateEventsPublisher,
    },
    services: {
      chainEventMapper,
      chainResyncService,
      chainSnapshotService,
      chainService,
      canonicalPlayerResolver,
      conflictPrecedencePolicy,
      conflictResolutionStore,
      connectionExplanationAccessService,
      connectionExplanationRepository,
      connectionExplanationService,
      connectionMetadataAccessService,
      connectionMetadataRepository,
      connectionMetadataService,
      connectionValidationService,
      dependencyPolicyService,
      matchProgressSnapshotService,
      matchTurnStateService,
      matchRuntimeService,
      matchSubmissionAuthGuard,
      nhlEvidenceLookupService,
      playerSubmissionValidationService,
      playerIdentityResolutionService,
      rateLimitService,
      validationSubmissionRateLimitService,
      requireSession,
      submissionLatencyMetricsService,
      submissionValidationService,
      submissionSessionAuth,
      usedPlayerReservationStore,
      timerResyncService,
      timerService,
      spectatorChainMetrics,
      spectatorChainPolicy,
      spectatorChainResyncService,
      spectatorChainRetryPolicy,
      spectatorChainSnapshotService,
      spectatorChainUpdatePublisher,
      submissionOperationalSignalsService,
      teammateValidationService,
      timeoutAuthz,
      timeoutRealtimeService,
      timeoutResolutionService,
      turnAdvanceService,
      turnAvailabilityService,
      turnDuplicateService,
      turnGuessService,
      turnInputService,
      turnTimerService,
      uc44SignalAccessGuard,
      uc44SubmissionAuthGuard,
      validationEvidenceService,
      validationFeedbackService,
      validationLatencyMetricsService,
    },
  };
  app.locals.practiceContext = {
    clock,
    repositories: {
      practiceRepository,
    },
    services: {
      chainProgressService,
      challengeGenerationPolicy,
      completionResultService,
      exitPracticeAttemptService,
      fullConnectionPathService,
      giveUpPracticeAttemptService,
      nhlValidationGateway,
      playerSearchService,
      rejectionEvaluationService,
      rejectionPayloadBuilder,
      requirePracticeAccess,
      searchPracticePlayersService,
      startPracticeAttemptService,
      submissionOutcomeTimingService,
      submitConnectionService,
    },
  };

  return app;
}

/**
 * Start the feature server with environment-driven configuration.
 */
/* c8 ignore start */
export function startServer() {
  dotenv.config({
    path: path.resolve(__dirname, "../../.env"),
  });

  const port = Number(process.env.PORT ?? 3100);
  const app = createApp();
  const shouldRunRankedMatchmakingTick = process.env.NODE_ENV !== "test";
  const rankedMatchmakingTickIntervalMs = 1000;
  const rankedMatchmakingTickHandle = shouldRunRankedMatchmakingTick
    ? setInterval(() => {
        app.locals.rankedMatchmakingContext?.services?.rankedMatchmakingQueueService?.processSearchTick?.();
      }, rankedMatchmakingTickIntervalMs)
    : null;

  if (typeof rankedMatchmakingTickHandle?.unref === "function") {
    rankedMatchmakingTickHandle.unref();
  }

  const server = app.listen(port, () => {
    console.log(`Feature API listening on port ${port}.`);
  });
  const matchTurnWebSocketServer = createMatchTurnWebSocketServer({
    app,
  });
  const rankedMatchmakingWebSocketServer =
    createRankedMatchmakingWebSocketServer({
      app,
    });
  const notificationWebSocketServer = createNotificationWebSocketServer({
    app,
  });
  if (typeof server.on === "function") {
    server.on("upgrade", (request, socket) => {
      void (async () => {
        if (await notificationWebSocketServer.handleUpgrade(request, socket)) {
          return;
        }

        if (
          await rankedMatchmakingWebSocketServer.handleUpgrade(request, socket)
        ) {
          return;
        }

        if (await matchTurnWebSocketServer.handleUpgrade(request, socket)) {
          return;
        }

        if (!socket.destroyed) {
          socket.destroy();
        }
      })().catch(() => {
        if (!socket.destroyed) {
          socket.destroy();
        }
      });
    });
    server.on("close", () => {
      if (rankedMatchmakingTickHandle) {
        clearInterval(rankedMatchmakingTickHandle);
      }
      app.locals.graphContext.repository.close().catch(() => {});
      app.locals.registrationContext.db.close();
    });
  }

  return server;
}
/* c8 ignore stop */

/**
 * Invoke the server only when the module is running as the CLI entry point.
 * @param {{
 *   argvPath?: string,
 *   filename?: string,
 *   starter?: typeof startServer
 * }} options
 */
export function runCliEntry(options = {}) {
  const argvPath = options.argvPath ?? process.argv[1];
  const filename = options.filename ?? __filename;
  const starter = options.starter ?? startServer;

  if (argvPath === filename) {
    return starter();
  }

  return null;
}

runCliEntry();
