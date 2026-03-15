/* Purpose: Expose the UC-17 host connect API handler for realtime connection and retry recovery. */
import { toPrivateLobbyConnectResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the lobby-connect handler.
 * @param {{
 *   lobbyConnectService: ReturnType<import('../../services/lobbyConnectService.js').createLobbyConnectService>
 * }} options
 */
export function createPrivateLobbyConnectHandler({ lobbyConnectService }) {
  return (request, response, next) => {
    try {
      const lobby = lobbyConnectService.connectHost({
        lobbyId: request.params.lobbyId,
        sessionAccountId: request.authenticatedSession.accountId
      });

      response.status(200).json(toPrivateLobbyConnectResponse(lobby));
    } catch (error) {
      next(error);
    }
  };
}
