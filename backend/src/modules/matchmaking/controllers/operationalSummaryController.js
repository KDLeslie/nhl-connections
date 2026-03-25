/* Purpose: Return the UC-41 operational summary for admin matchmaking oversight. */

/**
 * Create operational-summary endpoint handlers.
 * @param {{
 *   concurrentMatchmakingService: ReturnType<import('../services/concurrentMatchmakingService.js').createConcurrentMatchmakingService>,
 *   matchmakingAccessControl: ReturnType<import('../middleware/matchmakingAccessControl.js').createMatchmakingAccessControl>
 * }} options
 */
export function createOperationalSummaryController({
  concurrentMatchmakingService,
  matchmakingAccessControl
}) {
  return {
    getOperationalSummary(request, response) {
      if (!matchmakingAccessControl.requireAdmin(request)) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_ADMIN_FORBIDDEN',
          message: 'Admin access is required.'
        });
        return;
      }

      response.status(200).json(concurrentMatchmakingService.getOperationalSummary());
    }
  };
}
