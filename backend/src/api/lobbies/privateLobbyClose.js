/* Purpose: Expose the host stop-hosting API handler for private lobbies. */

/**
 * Create the private-lobby close handler.
 * @param {{
 *   privateLobbyLifecycleService: ReturnType<import('../../services/privateLobbyLifecycleService.js').createPrivateLobbyLifecycleService>
 * }} options
 */
export function createPrivateLobbyCloseHandler({ privateLobbyLifecycleService }) {
  return (request, response, next) => {
    try {
      privateLobbyLifecycleService.closeLobby({
        lobbyId: request.params.lobbyId,
        sessionAccountId: request.authenticatedSession.accountId
      });

      response.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
