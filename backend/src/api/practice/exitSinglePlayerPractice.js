/* Purpose: Handle active-practice exit requests while preserving completed results. */

/**
 * Create the UC-30 exit endpoint handler.
 * @param {{
 *   exitPracticeAttemptService: ReturnType<import('../../practice/services/exitPracticeAttemptService.js').createExitPracticeAttemptService>
 * }} options
 */
export function createExitSinglePlayerPracticeHandler({
  exitPracticeAttemptService
}) {
  return (request, response) => {
    const result = exitPracticeAttemptService.exit({
      practiceAttemptId: request.params.practiceAttemptId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(result.status).json(result.body);
  };
}
