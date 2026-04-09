/* Purpose: Handle single-player practice startup requests against the practice service layer. */

/**
 * Create the UC-30 start endpoint handler.
 * @param {{
 *   startPracticeAttemptService: ReturnType<import('../../practice/services/startPracticeAttemptService.js').createStartPracticeAttemptService>
 * }} options
 */
export function createStartSinglePlayerPracticeHandler({
  startPracticeAttemptService
}) {
  return (request, response) => {
    const result = startPracticeAttemptService.start({
      accountId: request.practiceActor.accountId,
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(result.status).json(result.body);
  };
}
