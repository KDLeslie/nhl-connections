/* Purpose: Reset completed private matches back to lobby state and transfer host ownership when needed. */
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

function findActiveParticipantByPlayer(lobby, player) {
  return (
    lobby.participants.find(
      (participant) => !participant.removedAt && participantMatchesPlayer(participant, player)
    ) ?? null
  );
}

/**
 * Create the private-lobby rematch service.
 * @param {{
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createPrivateLobbyRematchService({
  errorCatalog,
  lobbyConnectionService,
  lobbyRepository,
  matchRuntimeService
}) {
  function getLobbyOrThrow(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== 'private') {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  return {
    requestRematch({ lobbyId, player }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      const participant = findActiveParticipantByPlayer(lobby, player);
      if (!participant) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_FORBIDDEN);
      }

      const runtimeMatch = matchRuntimeService.getMatch(lobbyId);
      if (!runtimeMatch || runtimeMatch.status !== 'completed') {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_READY, {
          message: 'Rematch is available once the current match has completed.'
        });
      }

      const currentHost = lobby.participants.find((entry) =>
        entry.participantId === lobby.hostParticipantId
      );
      const hostIsActive = Boolean(currentHost && !currentHost.removedAt);
      const transferOwnership = !hostIsActive;

      if (transferOwnership && player.role !== 'registered_user') {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_START_FORBIDDEN, {
          message:
            'The lobby owner left. A registered participant must accept rematch first to become the new owner.'
        });
      }

      const updatedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => {
        let nextHostParticipantId = currentLobby.hostParticipantId;
        let nextHostAccountId = currentLobby.hostAccountId;

        const nextParticipants = currentLobby.participants.map((entry) => ({ ...entry }));

        if (transferOwnership) {
          nextHostParticipantId = participant.participantId;
          nextHostAccountId = participant.accountId ?? null;

          for (const entry of nextParticipants) {
            if (entry.participantId === participant.participantId) {
              entry.canInvite = true;
              entry.role = 'host';
              continue;
            }

            if (isHostParticipant(entry, currentLobby)) {
              entry.canInvite = false;
              entry.role = 'invited';
            }
          }
        }

        return {
          ...currentLobby,
          hostAccountId: nextHostAccountId,
          hostParticipantId: nextHostParticipantId,
          matchStartedAt: null,
          participants: nextParticipants,
          status: LOBBY_STATUS.ACTIVE
        };
      });

      return {
        lobby: updatedLobby,
        ownerTransferred: transferOwnership
      };
    }
  };
}
