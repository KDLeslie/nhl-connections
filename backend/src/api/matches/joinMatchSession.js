/* Purpose: Handle UC-40 first-time join and reconnect/resync snapshot bootstrap requests. */

/**
 * Create the realtime join/resync controller.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>,
 *   playerSubmissionValidationService?: ReturnType<import('../../services/playerSubmissionValidationService.js').createPlayerSubmissionValidationService>
 * }} options
 */
export function createJoinMatchSessionController({
  realtimeMatchService,
  playerSubmissionValidationService = {
    getReconnectContext() {
      return null;
    }
  }
}) {
  return {
    join(request, response, next) {
      try {
        const result = realtimeMatchService.joinOrResync({
          actor: request.matchActor,
          matchId: request.params.matchId,
          mode: 'join',
          participantId: request.matchParticipant.participantId,
          resyncDelayMs:
            typeof request.body?.resyncDelayMs === 'number' ? request.body.resyncDelayMs : 0
        });
        response.status(200).json({
          ...result,
          invalidSubmissionContext: playerSubmissionValidationService.getReconnectContext({
            matchId: request.params.matchId,
            participantId: request.matchParticipant.participantId
          })
        });
      } catch (error) {
        next(error);
      }
    },
    resync(request, response, next) {
      try {
        const result = realtimeMatchService.joinOrResync({
          actor: request.matchActor,
          matchId: request.params.matchId,
          mode: 'resync',
          participantId: request.matchParticipant.participantId,
          resyncDelayMs:
            typeof request.body?.resyncDelayMs === 'number' ? request.body.resyncDelayMs : 0
        });
        response.status(200).json({
          ...result,
          invalidSubmissionContext: playerSubmissionValidationService.getReconnectContext({
            matchId: request.params.matchId,
            participantId: request.matchParticipant.participantId
          })
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
