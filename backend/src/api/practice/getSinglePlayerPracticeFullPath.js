/* Purpose: Return the UC-33 full-path review payload for the owning practice caller session. */

/**
 * Create the UC-33 full-path review endpoint handler.
 * @param {{
 *   fullConnectionPathService: ReturnType<import('../../practice/services/fullConnectionPathService.js').createFullConnectionPathService>
 * }} options
 */
export function createGetSinglePlayerPracticeFullPathHandler({
  fullConnectionPathService
}) {
  return (request, response) => {
    const result = fullConnectionPathService.getFullPathView({
      practiceAttemptId: request.params.practiceAttemptId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(result.status).json(result.body);
  };
}
