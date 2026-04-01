/* Purpose: Handle single-player practice submission requests with authoritative validation outcomes. */

/**
 * Create the UC-30 submit endpoint handler.
 * @param {{
 *   submitConnectionService: ReturnType<import('../../practice/services/submitConnectionService.js').createSubmitConnectionService>
 * }} options
 */
export function createSubmitSinglePlayerConnectionHandler({
  submitConnectionService
}) {
  return async (request, response, next) => {
    try {
      const result = await submitConnectionService.submit({
        practiceAttemptId: request.params.practiceAttemptId,
        sessionKey: request.practiceActor.sessionKey,
        submittedCanonicalPlayerId: String(request.body?.submittedCanonicalPlayerId ?? ''),
        submittedPlayerText: String(request.body?.submittedPlayerText ?? '')
      });

      response.status(result.status).json(result.body);
    } catch (error) {
      next(error);
    }
  };
}
