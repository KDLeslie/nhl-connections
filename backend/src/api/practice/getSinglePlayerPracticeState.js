/* Purpose: Return the current single-player practice state for the owning caller session. */
import { toPracticeStatePayload } from '../../practice/types.js';

/**
 * Create the UC-30 current-state endpoint handler.
 * @param {{
 *   nhlValidationGateway: ReturnType<import('../../practice/services/nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../../practice/repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createGetSinglePlayerPracticeStateHandler({
  nhlValidationGateway,
  practiceRepository
}) {
  return (request, response) => {
    const attempt = practiceRepository.getAccessibleAttempt({
      practiceAttemptId: request.params.practiceAttemptId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(200).json(
      toPracticeStatePayload({
        attempt,
        getPlayerById: (playerId) => nhlValidationGateway.getPlayerById(playerId)
      })
    );
  };
}
