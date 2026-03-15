/* Purpose: Expose the UC-17 invite-regeneration API handler for host-only lobby management. */
import { toPrivateLobbyInviteResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the invite-regeneration handler.
 * @param {{
 *   lobbyInviteService: ReturnType<import('../../services/lobbyInviteService.js').createLobbyInviteService>
 * }} options
 */
export function createPrivateLobbyInviteRegenerateHandler({ lobbyInviteService }) {
  return (request, response, next) => {
    try {
      const lobby = lobbyInviteService.regenerateInvite({
        lobbyId: request.params.lobbyId,
        sessionAccountId: request.authenticatedSession.accountId
      });

      response.status(200).json(toPrivateLobbyInviteResponse(lobby));
    } catch (error) {
      next(error);
    }
  };
}
