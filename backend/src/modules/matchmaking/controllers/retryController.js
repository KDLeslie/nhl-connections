/* Purpose: Handle UC-41 explicit retry-after-recovery requests. */

/**
 * Create retry handlers.
 * @param {{
 *   concurrentMatchmakingService: ReturnType<import('../services/concurrentMatchmakingService.js').createConcurrentMatchmakingService>,
 *   matchmakingAccessControl: ReturnType<import('../middleware/matchmakingAccessControl.js').createMatchmakingAccessControl>
 * }} options
 */
export function createRetryController({
  concurrentMatchmakingService,
  matchmakingAccessControl
}) {
  return {
    postRetry(request, response) {
      const session = matchmakingAccessControl.resolvePlayerSession(request);
      if (!session) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_FORBIDDEN',
          message: 'A valid player session is required.'
        });
        return;
      }

      const outcome = concurrentMatchmakingService.retryRequest({
        requestId: request.params.requestId,
        session
      });
      response.status(outcome.status).json(outcome.body);
    }
  };
}
