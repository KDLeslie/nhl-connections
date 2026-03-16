/* Purpose: Expose the invite-link private-lobby join API handler for guest and registered players. */
import { toPrivateLobbyJoinResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the private-lobby join handler.
 * @param {{
 *   privateLobbyJoinService: ReturnType<import('../../services/privateLobbyJoinService.js').createPrivateLobbyJoinService>
 * }} options
 */
export function createPrivateLobbyJoinHandler({ privateLobbyJoinService }) {
  return (request, response, next) => {
    try {
      const result = privateLobbyJoinService.joinLobby({
        inviteCode: request.body?.inviteCode,
        player: request.privateLobbyPlayer
      });

      response.status(200).json(
        toPrivateLobbyJoinResponse(result.lobby, {
          participantId: result.participantId
        })
      );
    } catch (error) {
      next(error);
    }
  };
}
