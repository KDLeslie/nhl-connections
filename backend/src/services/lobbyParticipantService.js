/* Purpose: Handle UC-17 host moderation actions for removing invited participants before match start. */
import { isHostParticipant } from '../models/lobby.js';
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

/**
 * Create the private-lobby participant service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createLobbyParticipantService({
  clock,
  errorCatalog,
  lobbyEventsPublisher,
  lobbyRepository
}) {
  return {
    removeParticipant({ lobbyId, participantId, sessionAccountId }) {
      const lobby = lobbyRepository.getLobby(lobbyId);
      if (!lobby) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      if (lobby.hostAccountId !== sessionAccountId) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
      }

      const participant = lobby.participants.find(
        (entry) => entry.participantId === participantId && !entry.removedAt
      );
      if (!participant) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_NOT_FOUND);
      }

      if (lobby.matchStartedAt || isHostParticipant(participant, lobby)) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_REMOVAL_FORBIDDEN);
      }

      const removedAt = clock.now().toISOString();
      const updatedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        participants: currentLobby.participants.map((entry) =>
          entry.participantId === participantId
            ? {
                ...entry,
                removedAt
              }
            : entry
        )
      }));

      lobbyEventsPublisher.publish({
        eventType: 'lobby.participant_removed',
        lobbyId,
        payload: {
          lobbyId,
          participantId,
          removedAt
        }
      });

      return updatedLobby;
    }
  };
}
