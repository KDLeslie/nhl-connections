/* Purpose: Read the latest private-lobby roster state for an authorized host or participant. */
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

function stablePlayerIdentity(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

function normalizeParticipantId(participantId, errorCatalog) {
  const normalizedParticipantId = String(participantId ?? '').trim();

  if (!normalizedParticipantId) {
    throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_PARTICIPANT_ID);
  }

  return normalizedParticipantId;
}

function participantMatchesPlayer(participant, player) {
  const playerIdentity = stablePlayerIdentity(player);

  return (
    participant.playerId === playerIdentity ||
    (player.role === 'registered_user' && participant.accountId === player.accountId)
  );
}

/**
 * Create the private-lobby state reader.
 * @param {{
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null
 * }} options
 */
export function createPrivateLobbyStateService({
  errorCatalog,
  lobbyConnectionService,
  lobbyRepository,
  prematchPowerupLoadoutService = null
}) {
  return {
    getLobbyState({ lobbyId, participantId, player }) {
      const normalizedParticipantId = normalizeParticipantId(participantId, errorCatalog);
      const lobby = lobbyRepository.getLobby(lobbyId);

      if (!lobby || lobby.visibility !== 'private') {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      const participant = lobby.participants.find(
        (entry) =>
          entry.participantId === normalizedParticipantId &&
          !entry.removedAt &&
          participantMatchesPlayer(entry, player)
      );
      if (!participant) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
      }

      const participantRole = participant.accountId ? 'registered_user' : 'guest_user';
      if (typeof participant.playerId === 'string' && participant.playerId.trim().length > 0) {
        prematchPowerupLoadoutService?.ensureSetupSession({
          matchId: lobby.lobbyId,
          participantId: participant.playerId,
          participantRole
        });
      }

      return lobbyRepository.getLobby(lobbyId);
    }
  };
}
