/* Purpose: Expose the UC-40 reliability-summary review endpoint. */

/**
 * Create the reliability-summary controller.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createGetReliabilitySummaryController({
  realtimeMatchService
}) {
  return {
    get(request, response, next) {
      try {
        const summary = realtimeMatchService.getReliabilitySummary(request.params.matchId);
        response.status(200).json({
          matchId: summary.matchId,
          observed: summary.observed,
          policy: summary.policy,
          policyCompliant: summary.policyCompliant
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
