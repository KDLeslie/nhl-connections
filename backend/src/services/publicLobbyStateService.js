/* Purpose: Read the latest UC-18 public-lobby snapshot for an assigned participant. */
import { createLobbyStateSnapshot } from '../models/publicLobby.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../models/publicLobbyErrors.js';

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function stablePlayerIdentity(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

function normalizeParticipantId(participantId) {
  const normalizedParticipantId = String(participantId ?? '').trim();

  if (!normalizedParticipantId) {
    throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.INVALID_PREFERENCES, {
      fieldErrors: [
        {
          field: 'participantId',
          message: 'participantId is required.',
          reason: 'required'
        }
      ]
    });
  }

  return normalizedParticipantId;
}

/**
 * Create the public-lobby state reader.
 * @param {{
 *   clock?: { now: () => Date },
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createPublicLobbyStateService({
  clock = { now: () => new Date() },
  lobbyRepository
}) {
  return {
    getLobbyState({ lobbyId, participantId, player }) {
      const normalizedParticipantId = normalizeParticipantId(participantId);
      const lobby = lobbyRepository.getLobby(lobbyId);
      const playerIdentity = stablePlayerIdentity(player);

      if (!lobby || lobby.visibility !== 'public') {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      const hasActiveAssignment = listActiveParticipants(lobby).some(
        (participant) =>
          participant.participantId === normalizedParticipantId &&
          participant.playerId === playerIdentity
      );

      if (!hasActiveAssignment) {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      return {
        stateSnapshot: createLobbyStateSnapshot(lobby, {
          capturedAt: clock.now().toISOString()
        })
      };
    }
  };
}
