/* Purpose: Expose the UC-17 host moderation API handler for removing invited players before match start. */

/**
 * Create the participant-removal handler.
 * @param {{
 *   lobbyParticipantService: ReturnType<import('../../services/lobbyParticipantService.js').createLobbyParticipantService>
 * }} options
 */
export function createPrivateLobbyRemoveParticipantHandler({ lobbyParticipantService }) {
  return (request, response, next) => {
    try {
      lobbyParticipantService.removeParticipant({
        lobbyId: request.params.lobbyId,
        participantId: request.params.participantId,
        sessionAccountId: request.authenticatedSession.accountId
      });

      response.status(204).end();
    } catch (error) {
      next(error);
    }
  };
}
