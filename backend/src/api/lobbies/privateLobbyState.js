/* Purpose: Expose the private-lobby state API handler for host and participant polling. */
import { toPrivateLobbyStateResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the private-lobby state handler.
 * @param {{
 *   privateLobbyStateService: ReturnType<import('../../services/privateLobbyStateService.js').createPrivateLobbyStateService>
 * }} options
 */
export function createPrivateLobbyStateHandler({ privateLobbyStateService }) {
  return (request, response, next) => {
    try {
      const lobby = privateLobbyStateService.getLobbyState({
        lobbyId: request.params.lobbyId,
        participantId: request.query.participantId,
        player: request.privateLobbyPlayer
      });

      response.status(200).json(toPrivateLobbyStateResponse(lobby));
    } catch (error) {
      next(error);
    }
  };
}
