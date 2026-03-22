/* Purpose: Expose the host start-match API handler for private lobbies. */
import { toPrivateLobbyStateResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the private-lobby start-match handler.
 * @param {{
 *   privateLobbyStartService: ReturnType<import('../../services/privateLobbyStartService.js').createPrivateLobbyStartService>
 * }} options
 */
export function createPrivateLobbyStartMatchHandler({ privateLobbyStartService }) {
  return (request, response, next) => {
    try {
      const lobby = privateLobbyStartService.startMatch({
        lobbyId: request.params.lobbyId,
        sessionAccountId: request.authenticatedSession.accountId
      });

      response.status(200).json(toPrivateLobbyStateResponse(lobby));
    } catch (error) {
      next(error);
    }
  };
}
