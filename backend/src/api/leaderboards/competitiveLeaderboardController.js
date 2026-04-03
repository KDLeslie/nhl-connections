/* Purpose: Expose UC-29 / SC-29 / AT-29 competitive-leaderboard retrieval with view switching, own-rank gating, and recovery semantics. */
import express from 'express';
import { ApiError } from '../error-handler.js';
import { GUEST_SESSION_STATUS } from '../../models/guest/guestSessionModel.js';
import { ROLES } from '../../security/roles.js';

/**
 * Resolve a viewer session for leaderboard reads.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null,
 *   request: import('express').Request
 * }} options
 */
function resolveSession({
  authenticatedSessionModel,
  guestSessionModel,
  sessionPresenceService = null,
  request
}) {
  const registeredSessionId = request.headers['x-session-id'];

  if (typeof registeredSessionId === 'string' && registeredSessionId) {
    const session = authenticatedSessionModel.findById(registeredSessionId);

    if (!session || session.status !== 'active') {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
        message: 'A valid session is required to view the competitive leaderboard.',
        status: 401
      });
    }

    const refreshedSession = sessionPresenceService?.touchSession(session) ?? session;
    if (
      refreshedSession.role !== ROLES.REGISTERED_USER &&
      refreshedSession.role !== ROLES.ADMIN
    ) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_FORBIDDEN',
        message: 'This role cannot access the competitive leaderboard.',
        status: 403
      });
    }

    return {
      accountId: refreshedSession.accountId,
      playerType: refreshedSession.role,
      sessionId: refreshedSession.sessionId
    };
  }

  const guestSessionId = request.headers['x-guest-session-id'];
  const roleHeader = request.headers['x-player-role'];

  if (typeof guestSessionId === 'string' || typeof roleHeader === 'string') {
    const session =
      typeof guestSessionId === 'string' && guestSessionId
        ? guestSessionModel.findById(guestSessionId)
        : null;

    if (
      roleHeader !== ROLES.GUEST_USER ||
      !session ||
      session.role !== ROLES.GUEST_USER ||
      session.status === GUEST_SESSION_STATUS.TERMINATED
    ) {
      throw new ApiError({
        errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
        message: 'A valid guest session is required to view the competitive leaderboard.',
        status: 401
      });
    }

    return {
      guestSessionId: session.guestSessionId,
      playerType: ROLES.GUEST_USER
    };
  }

  throw new ApiError({
    errorCode: 'COMPETITIVE_LEADERBOARD_SESSION_INVALID',
    message: 'A valid session is required to view the competitive leaderboard.',
    status: 401
  });
}

/**
 * Create the competitive-leaderboard API router.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   competitiveLeaderboardPolicy: ReturnType<import('../../policies/leaderboards/competitiveLeaderboardPolicy.js').createCompetitiveLeaderboardPolicy>,
 *   competitiveLeaderboardService: ReturnType<import('../../services/leaderboards/competitiveLeaderboardService.js').createCompetitiveLeaderboardService>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   sessionPresenceService?: ReturnType<import('../../services/auth/sessionPresenceService.js').createSessionPresenceService> | null
 * }} options
 */
export function createCompetitiveLeaderboardController({
  authenticatedSessionModel,
  competitiveLeaderboardPolicy,
  competitiveLeaderboardService,
  guestSessionModel,
  sessionPresenceService = null
}) {
  const router = express.Router();

  router.get('/competitive', async (request, response, next) => {
    try {
      const sessionContext = resolveSession({
        authenticatedSessionModel,
        guestSessionModel,
        sessionPresenceService,
        request
      });
      const view = competitiveLeaderboardPolicy.assertViewRequest({
        qualifier: request.query.qualifier,
        scope: request.query.scope
      });
      const source = competitiveLeaderboardPolicy.assertSource(request.query.source);
      const requestId =
        typeof request.headers['x-request-id'] === 'string'
          ? request.headers['x-request-id']
          : 'competitive-leaderboard-read';
      const serviceResult = await competitiveLeaderboardService.getLeaderboardResult({
        requestId,
        sessionContext,
        source,
        view
      });

      if (serviceResult.status === 'stale_suppressed') {
        response.status(409).json({
          errorCode: 'COMPETITIVE_LEADERBOARD_STALE_RESULT_SUPPRESSED',
          message:
            'A newer leaderboard request is already active. Retry to load the current leaderboard view.',
          retryable: true,
          scope: serviceResult.scope,
          stateMessageKey: serviceResult.stateMessageKey
        });
        return;
      }

      if (serviceResult.status === 'temporary_unavailable') {
        response.status(503).json({
          autoRetryScheduled: serviceResult.autoRetryScheduled,
          manualRetryAvailable: serviceResult.manualRetryAvailable,
          message: serviceResult.message,
          messageCode: serviceResult.messageCode,
          nextAutoRetrySeconds: serviceResult.nextAutoRetrySeconds,
          panelState: serviceResult.panelState,
          qualifier: serviceResult.qualifier,
          retryable: serviceResult.retryable,
          scope: serviceResult.scope,
          stateMessageKey: serviceResult.stateMessageKey,
          status: serviceResult.status
        });
        return;
      }

      if (serviceResult.status === 'empty') {
        response.status(200).json({
          availableFallbackViews: serviceResult.availableFallbackViews,
          emptyStateVisible: serviceResult.emptyStateVisible,
          entries: serviceResult.entries,
          generatedAt: serviceResult.generatedAt,
          ownRankContext: serviceResult.ownRankContext ?? undefined,
          panelState: serviceResult.panelState,
          qualifier: serviceResult.qualifier,
          rankingPolicy: serviceResult.rankingPolicy,
          scope: serviceResult.scope,
          stateMessageKey: serviceResult.stateMessageKey,
          temporaryNoticeVisible: serviceResult.temporaryNoticeVisible
        });
        return;
      }

      response.status(200).json({
        emptyStateVisible: serviceResult.emptyStateVisible,
        entries: serviceResult.entries,
        generatedAt: serviceResult.generatedAt,
        ownRankContext: serviceResult.ownRankContext ?? undefined,
        panelState: serviceResult.panelState,
        qualifier: serviceResult.qualifier,
        rankingPolicy: serviceResult.rankingPolicy,
        scope: serviceResult.scope,
        stateMessageKey: serviceResult.stateMessageKey,
        temporaryNoticeVisible: serviceResult.temporaryNoticeVisible
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
