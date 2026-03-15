/* Purpose: Expose the UC-17 create-private-lobby API handler with idempotency-aware request mapping. */
import { toPrivateLobbyCreatedResponse } from './privateLobbyResponseMapper.js';

/**
 * Create the private-lobby creation handler.
 * @param {{
 *   lobbyCreateService: ReturnType<import('../../services/lobbyCreateService.js').createLobbyCreateService>
 * }} options
 */
export function createPrivateLobbyCreateHandler({ lobbyCreateService }) {
  return (request, response, next) => {
    try {
      const lobby = lobbyCreateService.createLobby({
        authenticatedSession: request.authenticatedSession,
        idempotencyKey: request.idempotencyKey,
        settings: request.body?.settings
      });

      response.status(201).json(toPrivateLobbyCreatedResponse(lobby));
    } catch (error) {
      next(error);
    }
  };
}
