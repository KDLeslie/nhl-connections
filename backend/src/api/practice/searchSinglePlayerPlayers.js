/* Purpose: Return multiplayer-style fuzzy player suggestions for an active single-player practice attempt. */

/**
 * Create the practice player-search endpoint handler.
 * @param {{
 *   searchPracticePlayersService: ReturnType<import('../../practice/services/searchPracticePlayersService.js').createSearchPracticePlayersService>
 * }} options
 */
export function createSearchSinglePlayerPlayersHandler({
  searchPracticePlayersService
}) {
  return (request, response) => {
    const result = searchPracticePlayersService.search({
      limit: request.query.limit,
      practiceAttemptId: request.params.practiceAttemptId,
      query: String(request.query.q ?? ''),
      sessionKey: request.practiceActor.sessionKey
    });

    response.status(200).json(result);
  };
}
