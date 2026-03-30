/* Purpose: Close the UC-33 full-path review flow without mutating stored practice data. */

/**
 * Create the UC-33 full-path close endpoint handler.
 * @param {{
 *   fullConnectionPathService: ReturnType<import('../../practice/services/fullConnectionPathService.js').createFullConnectionPathService>
 * }} options
 */
export function createCloseSinglePlayerPracticeFullPathHandler({
  fullConnectionPathService
}) {
  return (request, response) => {
    const result = fullConnectionPathService.closeFullPathView({
      practiceAttemptId: request.params.practiceAttemptId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(result.status).json(result.body);
  };
}
