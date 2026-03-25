/* Purpose: Return the UC-41 policy profile for admin review and contract visibility. */

/**
 * Create policy-profile endpoint handlers.
 * @param {{
 *   concurrentMatchmakingService: ReturnType<import('../services/concurrentMatchmakingService.js').createConcurrentMatchmakingService>,
 *   matchmakingAccessControl: ReturnType<import('../middleware/matchmakingAccessControl.js').createMatchmakingAccessControl>
 * }} options
 */
export function createPolicyController({
  concurrentMatchmakingService,
  matchmakingAccessControl
}) {
  return {
    getPolicyProfile(request, response) {
      if (!matchmakingAccessControl.requireAdmin(request)) {
        response.status(403).json({
          errorCode: 'MATCHMAKING_ADMIN_FORBIDDEN',
          message: 'Admin access is required.'
        });
        return;
      }

      response.status(200).json(concurrentMatchmakingService.createPolicyProfilePayload());
    }
  };
}
