/* Purpose: Handle give-up requests by transitioning an active practice attempt into optimal-solution review. */

/**
 * Create the UC-34 give-up endpoint handler.
 * @param {{
 *   giveUpPracticeAttemptService: ReturnType<import('../../practice/services/giveUpPracticeAttemptService.js').createGiveUpPracticeAttemptService>
 * }} options
 */
export function createGiveUpSinglePlayerPracticeHandler({
  giveUpPracticeAttemptService
}) {
  return (request, response) => {
    const result = giveUpPracticeAttemptService.giveUp({
      practiceAttemptId: request.params.practiceAttemptId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(result.status).json(result.body);
  };
}
