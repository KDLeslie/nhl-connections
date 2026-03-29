/* Purpose: Remove an assigned player from a UC-18 public lobby and reopen capacity for others. */
import { PUBLIC_LOBBY_STATUS } from '../models/publicLobby.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../models/publicLobbyErrors.js';
import { createPublicLobbyStreamId } from './realtime/publicLobbyEvents.js';

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function stablePlayerIdentity(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

/**
 * Create the public-lobby leave service.
 * @param {{
 *   clock?: { now: () => Date },
 *   joinAttemptService: ReturnType<import('./joinAttemptService.js').createJoinAttemptService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   publicLobbyEventsPublisher: ReturnType<import('./realtime/publicLobbyEvents.js').createPublicLobbyEventsPublisher>
 * }} options
 */
export function createPublicLobbyLeaveService({
  clock = { now: () => new Date() },
  joinAttemptService,
  lobbyRepository,
  publicLobbyEventsPublisher
}) {
  function publishEvent(player, eventType, payload) {
    publicLobbyEventsPublisher.publish({
      eventType,
      payload,
      streamId: createPublicLobbyStreamId(player)
    });
  }

  return {
    leavePublicLobby({ lobbyId, participantId, player }) {
      const lobby = lobbyRepository.getLobby(lobbyId);
      const playerIdentity = stablePlayerIdentity(player);

      if (!lobby || lobby.visibility !== 'public') {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      const activeParticipant = listActiveParticipants(lobby).find(
        (participant) =>
          participant.participantId === participantId &&
          participant.playerId === playerIdentity
      );
      if (!activeParticipant) {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      const removedAt = clock.now().toISOString();
      lobbyRepository.updateLobby(lobbyId, (currentLobby) => {
        const nextParticipants = currentLobby.participants.map((participant) =>
          participant.participantId === participantId
            ? {
                ...participant,
                removedAt
              }
            : participant
        );
        const nextReadyStatus = {
          ...currentLobby.readyStatus
        };
        delete nextReadyStatus[participantId];
        const nextCurrentPlayers = nextParticipants.filter(
          (participant) => !participant.removedAt
        ).length;
        const shouldKeepInProgress = currentLobby.status === PUBLIC_LOBBY_STATUS.IN_PROGRESS;
        const shouldClearCountdown = nextCurrentPlayers < 2;

        return {
          ...currentLobby,
          autoStartCountdownExpiresAt: shouldClearCountdown
            ? null
            : currentLobby.autoStartCountdownExpiresAt ?? null,
          autoStartCountdownStartedAt: shouldClearCountdown
            ? null
            : currentLobby.autoStartCountdownStartedAt ?? null,
          currentPlayers: nextCurrentPlayers,
          participants: nextParticipants,
          readyStatus: nextReadyStatus,
          stateVersion: Number(currentLobby.stateVersion) + 1,
          status: shouldKeepInProgress
            ? currentLobby.status
            : nextCurrentPlayers < 2
              ? PUBLIC_LOBBY_STATUS.OPEN
              : PUBLIC_LOBBY_STATUS.FILLING,
          updatedAt: removedAt
        };
      });

      joinAttemptService.clearPlayerState({
        player
      });
      publishEvent(player, 'public_lobby.left', {
        lobbyId,
        participantId,
        removedAt
      });
    }
  };
}
