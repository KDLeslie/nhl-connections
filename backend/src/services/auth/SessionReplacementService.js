/* Purpose: Apply the configured concurrent-session policy before a new login becomes active. */
import { ApiError } from '../../api/error-handler.js';
import {
  AUTH_ERROR_CODES,
  AUTH_REASON_CODES,
  AUTH_SUPPORT_REFERENCE
} from '../../api/auth/errorCodes.js';

/**
 * Create the session replacement service.
 * @param {{
 *   authenticatedSessionModel: ReturnType<import('../../models/auth/AuthenticatedSession.js').createAuthenticatedSessionModel>,
 *   clock: { now: () => Date },
 *   logger: ReturnType<import('./AuthOperationalEventLogger.js').createAuthOperationalEventLogger>,
 *   policy: ReturnType<import('../../config/authPolicy.js').getAuthPolicy>
 * }} options
 */
export function createSessionReplacementService({
  authenticatedSessionModel,
  clock,
  logger,
  policy
}) {
  return {
    replaceExistingSession({ accountId, newSessionId }) {
      const existingSession = authenticatedSessionModel.findActiveByAccountId(accountId);
      if (!existingSession) {
        return {
          previousSessionTerminated: false
        };
      }

      if (policy.concurrentSessionPolicy === 'deny_new') {
        throw new ApiError({
          details: {
            displacedSessionAt: existingSession.updatedAt,
            reasonCode: AUTH_REASON_CODES.CONCURRENT_SESSION_REPLACED,
            recommendedNextAction: 'continue_current_session',
            supportReference: AUTH_SUPPORT_REFERENCE.CONCURRENT_SESSION_REPLACED
          },
          errorCode: AUTH_ERROR_CODES.SESSION_REPLACED,
          message: 'Another active session already exists for this account.',
          status: 409
        });
      }

      const terminatedAt = clock.now().toISOString();
      authenticatedSessionModel.update({
        ...existingSession,
        sessionId: existingSession.sessionId,
        status: 'terminated',
        supersededBySessionId: newSessionId,
        terminatedAt,
        terminationReason: 'session_replaced',
        updatedAt: terminatedAt
      });
      logger.record({
        accountId,
        eventType: 'session_replaced',
        metadata: {
          displacedSessionAt: terminatedAt,
          replacementSessionId: newSessionId
        },
        occurredAt: terminatedAt,
        sessionId: existingSession.sessionId
      });

      return {
        displacedSessionAt: terminatedAt,
        previousSessionTerminated: true,
        reasonCode: AUTH_REASON_CODES.CONCURRENT_SESSION_REPLACED,
        recommendedNextAction: 're_authenticate_displaced_device',
        supportReference: AUTH_SUPPORT_REFERENCE.CONCURRENT_SESSION_REPLACED
      };
    }
  };
}
