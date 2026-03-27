/* Purpose: Serve the UC-43 suspicious-action audit summary for admin review. */

/**
 * Create the suspicious audit summary controller.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createGetSuspiciousAuditSummaryController({
  realtimeMatchService
}) {
  return {
    get(request, response, next) {
      try {
        response.status(200).json(
          realtimeMatchService.getSuspiciousAuditSummary(request.params.matchId)
        );
      } catch (error) {
        next(error);
      }
    }
  };
}

