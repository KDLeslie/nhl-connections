/* Purpose: Expose guest-session start, retry, and termination endpoints with quantified retry and cooldown semantics. */
import express from 'express';
import { ApiError } from '../error-handler.js';

export const GUEST_ERROR_CODES = Object.freeze({
  GAME_START_FAILED: 'GAME_START_FAILED',
  GAME_START_FAILED_INITIAL: 'GAME_START_FAILED_INITIAL',
  GUEST_SESSION_TERMINATED: 'GUEST_SESSION_TERMINATED',
  GUEST_SESSION_THROTTLED: 'GUEST_SESSION_THROTTLED',
  GUEST_SESSION_UNAVAILABLE: 'GUEST_SESSION_UNAVAILABLE'
});

/**
 * Derive a non-secret anonymous identity key for guest cooldown enforcement.
 * @param {import('express').Request} request
 */
function getIdentityKey(request) {
  const headerValue = request.headers['x-guest-identity-key'];
  if (typeof headerValue === 'string' && headerValue.length > 0) {
    return headerValue;
  }

  return 'anonymous-player';
}

/**
 * Create the guest-session router.
 * @param {{
 *   cooldownPolicy: ReturnType<import('../../services/guest/cooldownPolicy.js').createCooldownPolicy>,
 *   guestAuthzGuard: ReturnType<import('./guestAuthzGuard.js').createGuestAuthzGuard>,
 *   guestOperationalEventService: ReturnType<import('../../services/guest/guestOperationalEventService.js').createGuestOperationalEventService>,
 *   guestRealtimeIntegrityService: ReturnType<import('../../services/guest/guestRealtimeIntegrityService.js').createGuestRealtimeIntegrityService>,
 *   guestSessionManager: ReturnType<import('../../services/guest/guestSessionManager.js').createGuestSessionManager>,
 *   guestStartFlowService: ReturnType<import('../../services/guest/guestStartFlowService.js').createGuestStartFlowService>
 * }} options
 */
export function createGuestSessionRouter({
  cooldownPolicy,
  guestAuthzGuard,
  guestOperationalEventService,
  guestRealtimeIntegrityService,
  guestSessionManager,
  guestStartFlowService
}) {
  const router = express.Router();

  router.post('/sessions', guestAuthzGuard.allowAnonymousCreate(), (request, response, next) => {
    const identityKey = getIdentityKey(request);
    const requestedMode = request.body?.mode;

    try {
      cooldownPolicy.assertCreationAllowed(identityKey);
      const result = guestStartFlowService.startGuestPlay({
        mode: requestedMode
      });
      cooldownPolicy.clearFailureState(identityKey);

      if (result.kind === 'success') {
        response.status(201).json({
          gameSessionId: result.gameSession.gameSessionId,
          gameStatus: result.gameSession.status,
          guestSessionId: result.session.guestSessionId,
          modeAccess: result.session.modeAccess,
          role: result.session.role
        });
        return;
      }

      response.status(503).json({
        errorCode: GUEST_ERROR_CODES.GAME_START_FAILED_INITIAL,
        guestSessionId: result.session.guestSessionId,
        guestSessionStatus: result.session.status,
        message: 'The game could not be started yet. You can retry from the guest entry point.',
        retryWindow: result.retryWindow,
        safeRetryState: true
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.errorCode === GUEST_ERROR_CODES.GUEST_SESSION_UNAVAILABLE
      ) {
        guestOperationalEventService.record({
          eventType: 'create_failed',
          identityKey,
          metadata: {
            mode: requestedMode
          }
        });

        const throttleError = cooldownPolicy.recordCreationFailure(identityKey);
        next(throttleError ?? error);
        return;
      }

      next(error);
    }
  });

  router.use('/sessions/:guestSessionId', guestAuthzGuard.requireGuestSession());

  router.post('/sessions/:guestSessionId/retry-start', (request, response, next) => {
    try {
      const result = guestStartFlowService.retryGuestPlay({
        guestSessionId: request.params.guestSessionId
      });

      response.status(200).json({
        gameSessionId: result.gameSession.gameSessionId,
        gameStatus: result.gameSession.status,
        guestSessionId: result.session.guestSessionId
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/sessions/:guestSessionId', (request, response, next) => {
    try {
      const session = guestSessionManager.getRequiredSession(request.params.guestSessionId);
      guestRealtimeIntegrityService.endGameSession(session.currentGameSessionId);
      guestSessionManager.terminateSession({
        guestSessionId: session.guestSessionId,
        reason: 'player_exit'
      });

      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
