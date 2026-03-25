/* Purpose: Handle private-lobby self-leave and host-close lifecycle actions. */
import { isHostParticipant } from '../models/lobby.js';
import { LOBBY_ERROR_CODES, LOBBY_STATUS } from '../types/lobby.js';

function stablePlayerIdentity(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

function participantMatchesPlayer(participant, player) {
  const playerIdentity = stablePlayerIdentity(player);

  return (
    participant.playerId === playerIdentity ||
    (player.role === 'registered_user' && participant.accountId === player.accountId)
  );
}

/**
 * Create the private-lobby leave/close service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchRuntimeService?: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createPrivateLobbyLifecycleService({
  clock,
  errorCatalog,
  lobbyConnectionService,
  lobbyEventsPublisher,
  lobbyRepository,
  matchRuntimeService = {
    getMatch() {
      return null;
    }
  }
}) {
  function getLobbyOrThrow(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== 'private') {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  return {
    closeLobby({ lobbyId, sessionAccountId }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      if (lobby.hostAccountId !== sessionAccountId) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_CLOSE_FORBIDDEN);
      }

      const closedAt = clock.now().toISOString();
      lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        graceWindowExpiresAt: closedAt,
        participants: currentLobby.participants.map((participant) =>
          participant.removedAt
            ? participant
            : {
                ...participant,
                removedAt: closedAt
              }
        ),
        status: LOBBY_STATUS.EXPIRED
      }));

      lobbyEventsPublisher.publish({
        eventType: 'lobby.closed',
        lobbyId,
        payload: {
          closedAt,
          lobbyId
        }
      });
    },
    leaveLobby({ lobbyId, participantId, player }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      const participant = lobby.participants.find(
        (entry) => entry.participantId === participantId && !entry.removedAt
      );
      if (!participant) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_NOT_FOUND);
      }

      const isHost = isHostParticipant(participant, lobby);
      if (isHost) {
        const runtimeMatch = matchRuntimeService.getMatch(lobbyId);
        const canLeaveAsHost =
          Boolean(lobby.matchStartedAt) && runtimeMatch?.status === 'completed';

        if (!canLeaveAsHost) {
          throw errorCatalog.create(LOBBY_ERROR_CODES.PARTICIPANT_REMOVAL_FORBIDDEN, {
            message: 'Use the host stop-hosting action instead of leaving the lobby as host.'
          });
        }
      }

      const playerIsHost =
        player.role === 'registered_user' && lobby.hostAccountId === player.accountId;
      const playerIsParticipant = participantMatchesPlayer(participant, player);
      if (!playerIsHost && !playerIsParticipant) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
      }

      const removedAt = clock.now().toISOString();
      lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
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
    }
  };
}
