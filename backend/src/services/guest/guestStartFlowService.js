/* Purpose: Orchestrate guest-session creation, initial game start, safe retry state, and retry-start recovery. */
import { ApiError } from '../../api/error-handler.js';
import { GUEST_TERMINATION_REASONS } from '../../models/guest/guestSessionModel.js';

export const SAFE_RETRY_STATE_THRESHOLD_MILLISECONDS = 5 * 1000;

/**
 * Create the guest start-flow orchestration service.
 * @param {{
 *   afterSafeRetryFailure?: () => void,
 *   clock: { now: () => Date },
 *   guestRealtimeIntegrityService: ReturnType<import('./guestRealtimeIntegrityService.js').createGuestRealtimeIntegrityService>,
 *   guestSessionManager: ReturnType<import('./guestSessionManager.js').createGuestSessionManager>,
 *   retryWindowPolicy: ReturnType<import('./retryWindowPolicy.js').createRetryWindowPolicy>
 * }} options
 */
export function createGuestStartFlowService({
  afterSafeRetryFailure,
  clock,
  guestRealtimeIntegrityService,
  guestSessionManager,
  retryWindowPolicy
}) {
  /**
   * Enforce the 5-second safe-retry-state threshold after detecting an initial game-start failure.
   * @param {Date} failureDetectedAt
   */
  function assertSafeRetryTiming(failureDetectedAt) {
    const elapsedMilliseconds = clock.now().getTime() - failureDetectedAt.getTime();
    if (elapsedMilliseconds > SAFE_RETRY_STATE_THRESHOLD_MILLISECONDS) {
      throw new ApiError({
        errorCode: 'SAFE_RETRY_STATE_TIMEOUT',
        message: 'The guest session could not return to a safe retry state in time.',
        status: 500
      });
    }
  }

  return {
    assertSafeRetryTiming,
    /**
     * Create a guest session and attempt the initial game start.
     * @param {{ mode?: string }} options
     */
    startGuestPlay({ mode } = {}) {
      const session = guestSessionManager.createSession({ mode });
      const resolvedMode = session.preferredMode;

      try {
        const gameSession = guestRealtimeIntegrityService.startGameSession({
          guestSessionId: session.guestSessionId,
          mode: resolvedMode
        });
        const activeSession = guestSessionManager.restoreActiveSession({
          gameSessionId: gameSession.gameSessionId,
          guestSessionId: session.guestSessionId,
          mode: resolvedMode
        });

        return {
          gameSession,
          kind: 'success',
          session: activeSession
        };
      } catch (error) {
        const failureDetectedAt = clock.now();
        const partialGameSessionId = error instanceof ApiError ? error.details?.partialGameSessionId : null;

        guestRealtimeIntegrityService.cleanupPartialGameSession({
          guestSessionId: session.guestSessionId,
          partialGameSessionId
        });
        afterSafeRetryFailure?.();

        const retrySession = guestSessionManager.openRetryWindow({
          guestSessionId: session.guestSessionId,
          safeRetryStateReadyAt: clock.now().toISOString()
        });
        assertSafeRetryTiming(failureDetectedAt);

        return {
          kind: 'safe_retry',
          retryWindow: retryWindowPolicy.describe(retrySession),
          session: retrySession
        };
      }
    },
    /**
     * Retry game start for an existing guest session within the quantified retry window.
     * @param {{ guestSessionId: string }} options
     */
    retryGuestPlay({ guestSessionId }) {
      const retrySession = guestSessionManager.prepareRetry(guestSessionId);

      try {
        const gameSession = guestRealtimeIntegrityService.startGameSession({
          guestSessionId,
          isRetry: true,
          mode: retrySession.preferredMode
        });
        const activeSession = guestSessionManager.restoreActiveSession({
          gameSessionId: gameSession.gameSessionId,
          guestSessionId,
          mode: retrySession.preferredMode
        });

        return {
          gameSession,
          kind: 'success',
          session: activeSession
        };
      } catch (error) {
        const partialGameSessionId = error instanceof ApiError ? error.details?.partialGameSessionId : null;
        guestRealtimeIntegrityService.cleanupPartialGameSession({
          guestSessionId,
          partialGameSessionId
        });
        guestSessionManager.terminateSession({
          guestSessionId,
          reason: GUEST_TERMINATION_REASONS.RETRY_FAILED
        });

        throw new ApiError({
          details: {
            retryable: false
          },
          errorCode: 'GAME_START_FAILED',
          message: 'The guest game session could not be started again.',
          retryable: false,
          status: 503
        });
      }
    }
  };
}
