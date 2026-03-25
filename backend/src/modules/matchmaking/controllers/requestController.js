/* Purpose: Handle UC-41 matchmaking request submission and status polling HTTP flows. */
import {
  MATCHMAKING_FAILURE_REASON,
  MATCHMAKING_POLICY,
  MATCHMAKING_STATUS
} from '../policy/matchmakingPolicy.js';

function toSubmissionBody(request) {
  if (request.status === MATCHMAKING_STATUS.MATCHED) {
    return {
      assignedAt: request.terminalizedAt,
      matchId: request.matchId,
      requestId: request.requestId,
      status: MATCHMAKING_STATUS.MATCHED
    };
  }

  if (request.status === MATCHMAKING_STATUS.FAILED) {
    return {
      message: 'Matchmaking is temporarily unavailable. Retry when service is restored.',
      reason: MATCHMAKING_FAILURE_REASON.MATCHMAKING_TEMPORARILY_UNAVAILABLE,
      requestId: request.requestId,
      retryRequired: true,
      retryWindowSeconds: MATCHMAKING_POLICY.retryWindowSeconds,
      status: MATCHMAKING_STATUS.FAILED
    };
  }

  return {
    maxQueueWaitSeconds: MATCHMAKING_POLICY.queueExpirySeconds,
    message:
      request.queuePosition && request.queuePosition > 1
        ? 'High demand detected. You have been queued.'
        : 'Searching for a match.',
    queuePolicy: 'fifo',
    queuedAt: request.submittedAt,
    requestId: request.requestId,
    status: MATCHMAKING_STATUS.QUEUED
  };
}

/**
 * Create request submission/status handlers.
 * @param {{
 *   concurrentMatchmakingService: ReturnType<import('../services/concurrentMatchmakingService.js').createConcurrentMatchmakingService>,
 *   matchmakingAccessControl: ReturnType<import('../middleware/matchmakingAccessControl.js').createMatchmakingAccessControl>
 * }} options
 */
export function createRequestController({
  concurrentMatchmakingService,
  matchmakingAccessControl
}) {
  return {
    getRequestStatus(request, response) {
      const caller = matchmakingAccessControl.resolvePlayerSession(request);
      const adminSession = matchmakingAccessControl.requireAdmin(request);

      if (!caller && !adminSession) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_FORBIDDEN',
          message: 'A valid player or admin session is required.'
        });
        return;
      }

      const payload = concurrentMatchmakingService.getRequestResponse(request.params.requestId);
      if (!payload) {
        response.status(404).json({
          errorCode: 'MATCHMAKING_REQUEST_NOT_FOUND',
          message: 'The matchmaking request could not be found.'
        });
        return;
      }

      const ownedRequest = concurrentMatchmakingService.getRequest(request.params.requestId);
      if (
        caller &&
        !adminSession &&
        ownedRequest &&
        ownedRequest.sessionKey !== caller.sessionKey
      ) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_FORBIDDEN',
          message: 'You can only read your own matchmaking request.'
        });
        return;
      }

      response.status(200).json(payload);
    },
    postRequest(request, response) {
      const session = matchmakingAccessControl.resolvePlayerSession(request);
      if (!session) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_FORBIDDEN',
          message: 'A valid player session is required.'
        });
        return;
      }

      const outcome = concurrentMatchmakingService.submitRequest(session);
      if (outcome.throttled) {
        response.status(outcome.status).json({
          reason: outcome.body.reason,
          retryAfterSeconds: outcome.body.retryAfterSeconds,
          status: outcome.body.status
        });
        return;
      }

      response.status(outcome.status).json(toSubmissionBody(outcome.request));
    }
  };
}
