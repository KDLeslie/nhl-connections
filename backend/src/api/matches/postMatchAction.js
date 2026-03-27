/* Purpose: Accept UC-40 realtime state-changing actions with accepted/conflict/invalid/outage outcomes. */

/**
 * Create the realtime action-submission controller.
 * @param {{
 *   realtimeMatchService: ReturnType<import('../../services/realtime/realtimeMatchService.js').createRealtimeMatchService>
 * }} options
 */
export function createPostMatchActionController({
  realtimeMatchService
}) {
  return {
    post(request, response, next) {
      try {
        const result = realtimeMatchService.submitAction({
          action: request.body ?? {},
          actor: request.matchActor,
          matchId: request.params.matchId,
          participantId: request.matchParticipant.participantId
        });

        const status =
          result.validationStatus === 'accepted'
            ? 202
            : result.validationStatus === 'rejected_conflict'
              ? 409
              : result.validationStatus === 'rejected_replay' ||
                  result.validationStatus === 'rejected_out_of_turn'
                ? 409
                : 422;

        response.status(status).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
