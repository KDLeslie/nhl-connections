/* Purpose: Serve the UC-43 suspicious-action audit feed with admin-only filtering support. */

/**
 * Create the suspicious audit feed controller.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createGetSuspiciousAuditFeedController({
  realtimeMatchService
}) {
  return {
    get(request, response, next) {
      try {
        response.status(200).json({
          matchId: request.params.matchId,
          records: realtimeMatchService.getSuspiciousAuditFeed(request.params.matchId, {
            from: request.query.from,
            participantId: request.query.participantId,
            sessionId: request.query.sessionId,
            to: request.query.to
          })
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
