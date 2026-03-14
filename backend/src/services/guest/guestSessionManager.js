/* Purpose: Coordinate temporary guest-session creation, retry-state transitions, termination, and reuse blocking. */
import { ApiError } from '../../api/error-handler.js';
import {
  GUEST_SESSION_STATUS,
  GUEST_TERMINATION_REASONS
} from '../../models/guest/guestSessionModel.js';
import {
  GUEST_OPERATIONAL_EVENT_TYPES
} from './guestOperationalEventService.js';

/**
 * Create the guest-session lifecycle manager.
 * @param {{
 *   clock: { now: () => Date },
 *   enabledModes?: string[],
 *   guestOperationalEventService: ReturnType<import('./guestOperationalEventService.js').createGuestOperationalEventService>,
 *   guestSessionModel: ReturnType<import('../../models/guest/guestSessionModel.js').createGuestSessionModel>,
 *   retryWindowPolicy: ReturnType<import('./retryWindowPolicy.js').createRetryWindowPolicy>,
 *   testControls?: { guestCreationFailuresRemaining?: number }
 * }} options
 */
export function createGuestSessionManager({
  clock,
  enabledModes = ['casual', 'ranked', 'practice', 'private_lobby'],
  guestOperationalEventService,
  guestSessionModel,
  retryWindowPolicy,
  testControls = {}
}) {
  /**
   * Return the requested mode when it is enabled.
   * @param {string | undefined} mode
   */
  function resolveMode(mode) {
    const requestedMode = mode ?? enabledModes[0];
    if (!enabledModes.includes(requestedMode)) {
      throw new ApiError({
        errorCode: 'GUEST_MODE_NOT_ENABLED',
        message: 'The requested guest gameplay mode is not enabled.',
        status: 400
      });
    }

    return requestedMode;
  }

  /**
   * Auto-expire retry windows when a retry-pending session is inspected after expiry.
   * @param {string} guestSessionId
   */
  function expireRetryWindowIfNeeded(guestSessionId) {
    const session = guestSessionModel.findById(guestSessionId);
    if (!session || session.status !== GUEST_SESSION_STATUS.RETRY_PENDING) {
      return session;
    }

    if (!retryWindowPolicy.isExpired(session)) {
      return session;
    }

    const terminatedSession = terminateSession({
      guestSessionId,
      reason: GUEST_TERMINATION_REASONS.RETRY_WINDOW_EXPIRED
    });
    guestOperationalEventService.record({
      eventType: GUEST_OPERATIONAL_EVENT_TYPES.RETRY_WINDOW_EXPIRED,
      guestSessionId,
      metadata: {
        retryWindowOpenedAt: session.retryWindowOpenedAt
      }
    });

    return terminatedSession;
  }

  /**
   * Throw the documented terminated-session response and record the reuse attempt.
   * @param {string} guestSessionId
   */
  function throwTerminatedReuseError(guestSessionId) {
    guestOperationalEventService.record({
      eventType: GUEST_OPERATIONAL_EVENT_TYPES.TERMINATED_REUSE_ATTEMPT,
      guestSessionId,
      metadata: {
        attemptedAt: clock.now().toISOString()
      }
    });

    throw new ApiError({
      details: {
        requiresNewGuestStart: true
      },
      errorCode: 'GUEST_SESSION_TERMINATED',
      message: 'This guest session has already ended. Start a new guest session to play again.',
      status: 410
    });
  }

  /**
   * Terminate the guest session and delete all temporary guest state.
   * @param {{ guestSessionId: string, reason: string }} options
   */
  function terminateSession({ guestSessionId, reason }) {
    const terminatedAt = clock.now().toISOString();

    return guestSessionModel.update(guestSessionId, (session) => ({
      ...session,
      currentGameSessionId: null,
      guestCredentials: null,
      lastActivityAt: terminatedAt,
      playerState: null,
      retryAttemptCount: Number(session.retryAttemptCount ?? 0),
      retryWindowExpiresAt: null,
      retryWindowOpenedAt: null,
      safeRetryStateReadyAt: session.safeRetryStateReadyAt,
      status: GUEST_SESSION_STATUS.TERMINATED,
      terminationReason: reason
    }));
  }

  return {
    /**
     * Create a new temporary guest session or fail with the documented creation error.
     * @param {{ mode?: string, role?: 'guest_user' }} options
     */
    createSession({ mode, role = 'guest_user' } = {}) {
      if (Number(testControls.guestCreationFailuresRemaining ?? 0) > 0) {
        testControls.guestCreationFailuresRemaining -= 1;
        throw new ApiError({
          errorCode: 'GUEST_SESSION_UNAVAILABLE',
          message: 'Guest play is unavailable right now. Please try again.',
          retryable: true,
          status: 503
        });
      }

      const createdAt = clock.now().toISOString();
      const preferredMode = resolveMode(mode);

      return guestSessionModel.create({
        createdAt,
        modeAccess: enabledModes,
        preferredMode,
        role
      });
    },
    /**
     * Return a guest session and auto-expire retry windows when needed.
     * @param {string} guestSessionId
     */
    findSession(guestSessionId) {
      return expireRetryWindowIfNeeded(guestSessionId);
    },
    /**
     * Throw when the session is terminated or missing, otherwise return it.
     * @param {string} guestSessionId
     */
    getRequiredSession(guestSessionId) {
      const session = expireRetryWindowIfNeeded(guestSessionId);
      if (!session || session.status === GUEST_SESSION_STATUS.TERMINATED) {
        throwTerminatedReuseError(guestSessionId);
      }

      return session;
    },
    /**
     * Move an active guest session into the safe retry state after initial game-start failure.
     * @param {{ guestSessionId: string, safeRetryStateReadyAt?: string }} options
     */
    openRetryWindow({ guestSessionId, safeRetryStateReadyAt }) {
      return guestSessionModel.update(guestSessionId, (session) => {
        const retryWindow = retryWindowPolicy.openWindow();

        return {
          ...session,
          currentGameSessionId: null,
          lastActivityAt: clock.now().toISOString(),
          playerState: {
            ...session.playerState,
            currentMatchStateRef: null,
            updatedAt: clock.now().toISOString()
          },
          retryAttemptCount: 0,
          retryWindowExpiresAt: retryWindow.retryWindowExpiresAt,
          retryWindowOpenedAt: retryWindow.retryWindowOpenedAt,
          safeRetryStateReadyAt: safeRetryStateReadyAt ?? clock.now().toISOString(),
          status: GUEST_SESSION_STATUS.RETRY_PENDING,
          terminationReason: null
        };
      });
    },
    /**
     * Consume the single allowed retry attempt or reject expired/non-retryable sessions.
     * @param {string} guestSessionId
     */
    prepareRetry(guestSessionId) {
      const session = this.getRequiredSession(guestSessionId);
      if (session.status !== GUEST_SESSION_STATUS.RETRY_PENDING) {
        throw new ApiError({
          errorCode: 'GUEST_SESSION_NOT_RETRYABLE',
          message: 'This guest session is not currently waiting for a retry.',
          status: 409
        });
      }

      const retryWindow = retryWindowPolicy.describe(session);
      if (!retryWindow || retryWindow.remainingAttempts <= 0) {
        terminateSession({
          guestSessionId,
          reason: GUEST_TERMINATION_REASONS.RETRY_FAILED
        });
        throwTerminatedReuseError(guestSessionId);
      }

      return guestSessionModel.update(guestSessionId, (currentSession) => ({
        ...currentSession,
        lastActivityAt: clock.now().toISOString(),
        retryAttemptCount: Number(currentSession.retryAttemptCount ?? 0) + 1
      }));
    },
    resolveMode,
    /**
     * Restore the session to active gameplay after a successful game start or retry.
     * @param {{ gameSessionId: string, guestSessionId: string, mode: string }} options
     */
    restoreActiveSession({ gameSessionId, guestSessionId, mode }) {
      const resolvedMode = resolveMode(mode);

      return guestSessionModel.update(guestSessionId, (session) => ({
        ...session,
        currentGameSessionId: gameSessionId,
        lastActivityAt: clock.now().toISOString(),
        playerState: session.playerState
          ? {
              ...session.playerState,
              currentMatchStateRef: gameSessionId,
              updatedAt: clock.now().toISOString()
            }
          : null,
        preferredMode: resolvedMode,
        retryAttemptCount: 0,
        retryWindowExpiresAt: null,
        retryWindowOpenedAt: null,
        safeRetryStateReadyAt: null,
        status: GUEST_SESSION_STATUS.ACTIVE,
        terminationReason: null
      }));
    },
    terminateSession,
    throwTerminatedReuseError
  };
}
