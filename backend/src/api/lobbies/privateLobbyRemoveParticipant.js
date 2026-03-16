/* Purpose: Expose the private-lobby participant leave/remove API handler for hosts and invitees. */

/**
 * Create the participant-removal handler.
 * @param {{
 *   privateLobbyLifecycleService: ReturnType<import('../../services/privateLobbyLifecycleService.js').createPrivateLobbyLifecycleService>
 * }} options
 */
export function createPrivateLobbyRemoveParticipantHandler({ privateLobbyLifecycleService }) {
  return (request, response, next) => {
    try {
      privateLobbyLifecycleService.leaveLobby({
        lobbyId: request.params.lobbyId,
        participantId: request.params.participantId,
        player: request.privateLobbyPlayer
      });

      response.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
