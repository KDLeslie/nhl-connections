/* Purpose: Expose the private-lobby rematch reset API handler for completed matches. */
import { toPrivateLobbyStateResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the private-lobby rematch handler.
 * @param {{
 *   privateLobbyRematchService: ReturnType<import('../../services/privateLobbyRematchService.js').createPrivateLobbyRematchService>
 * }} options
 */
export function createPrivateLobbyRematchHandler({ privateLobbyRematchService }) {
  return (request, response, next) => {
    try {
      const rematch = privateLobbyRematchService.requestRematch({
        lobbyId: request.params.lobbyId,
        player: request.privateLobbyPlayer
      });

      response.status(200).json({
        ...toPrivateLobbyStateResponse(rematch.lobby),
        ownerTransferred: rematch.ownerTransferred
      });
    } catch (error) {
      next(error);
    }
  };
}
