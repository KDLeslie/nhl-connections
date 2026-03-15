/* Purpose: Orchestrate UC-17 host lobby connect attempts on top of the connection retry tracker. */
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

/**
 * Create the private-lobby connect service.
 * @param {{
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createLobbyConnectService({
  errorCatalog,
  lobbyConnectionService,
  lobbyRepository
}) {
  return {
    connectHost({ lobbyId, sessionAccountId }) {
      const lobby = lobbyRepository.getLobby(lobbyId);
      if (!lobby) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      return lobbyConnectionService.connectHost({
        lobby,
        sessionAccountId
      });
    }
  };
}
