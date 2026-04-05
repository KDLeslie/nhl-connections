/* Purpose: Handle UC-46 reconnect endpoint requests and identity-safe responses. */

/**
 * Create reconnect controller.
 * @param {{
 *   reconnectService: ReturnType<import('../services/connection/reconnectService.js').createReconnectService>
 * }} options
 */
export function createReconnectController({ reconnectService }) {
  return {
    post(request, response, next) {
      try {
        const result = reconnectService.reconnect({
          actor: request.matchActor,
          matchId: request.params.matchId,
          participantId: request.body?.participantId ?? request.matchParticipant?.participantId
        });
        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
