/* Purpose: Manage participant-scoped pre-match powerup loadouts for private lobbies. */
import {
  LOBBY_LIMITS,
  PRIVATE_LOBBY_POWERUP_OPTIONS
} from '../config/lobby.js';
import { LOBBY_ERROR_CODES } from '../types/lobby.js';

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

function toLoadoutKey(lobbyId, participantId) {
  return `${lobbyId}::${participantId}`;
}

function normalizeSelectedPowerupIds(selectedPowerupIds) {
  if (!Array.isArray(selectedPowerupIds)) {
    return null;
  }

  return selectedPowerupIds
    .filter((value) => typeof value === 'string' && value.trim().length > 0)
    .map((value) => value.trim());
}

/**
 * Create the private-lobby pre-match powerup loadout service.
 * @param {{
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createPrivateLobbyPowerupLoadoutService({
  errorCatalog,
  lobbyConnectionService,
  lobbyRepository
}) {
  const selectedPowerupIdsByLobbyParticipant = new Map();
  const allowedPowerupIds = new Set(
    PRIVATE_LOBBY_POWERUP_OPTIONS.map((option) => option.powerupId)
  );

  function getLobbyOrThrow(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== 'private') {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  function findParticipantOrThrow(lobby, player) {
    const participant = lobby.participants.find(
      (entry) => !entry.removedAt && participantMatchesPlayer(entry, player)
    );
    if (!participant) {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return participant;
  }

  function readSelectionLimit(lobby) {
    const configuredLimit = Number(lobby.settings?.powerupSlotsPerPlayer);
    if (
      Number.isInteger(configuredLimit) &&
      configuredLimit >= LOBBY_LIMITS.powerupSlotsPerPlayer.minimum &&
      configuredLimit <= LOBBY_LIMITS.powerupSlotsPerPlayer.maximum
    ) {
      return configuredLimit;
    }

    return LOBBY_LIMITS.powerupSlotsPerPlayer.default;
  }

  function getSelectedPowerupIds(lobby, participantId) {
    const inMemorySelection = selectedPowerupIdsByLobbyParticipant.get(
      toLoadoutKey(lobby.lobbyId, participantId)
    );
    if (Array.isArray(inMemorySelection)) {
      return [...inMemorySelection];
    }

    const participant = lobby.participants.find(
      (entry) => entry.participantId === participantId && !entry.removedAt
    );
    if (!participant || !Array.isArray(participant.selectedPowerupIds)) {
      return [];
    }

    return participant.selectedPowerupIds
      .filter((value) => typeof value === 'string' && value.trim().length > 0)
      .map((value) => value.trim());
  }

  function createLoadoutState(lobby, participantId) {
    return {
      powerupOptions: PRIVATE_LOBBY_POWERUP_OPTIONS.map((option) => ({ ...option })),
      selectedPowerupIds: getSelectedPowerupIds(lobby, participantId),
      selectionLimit: readSelectionLimit(lobby),
      setupWindowState: lobby.matchStartedAt ? 'locked' : 'open'
    };
  }

  return {
    getLoadout({ lobbyId, player }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);
      const participant = findParticipantOrThrow(lobby, player);

      return createLoadoutState(lobby, participant.participantId);
    },
    saveLoadout({ lobbyId, player, selectedPowerupIds }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);
      const participant = findParticipantOrThrow(lobby, player);

      if (lobby.matchStartedAt) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_READY, {
          message: 'Powerup loadout can only be edited before the match starts.'
        });
      }

      const normalized = normalizeSelectedPowerupIds(selectedPowerupIds);
      if (!normalized) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_SETTINGS, {
          fieldErrors: [
            {
              field: 'selectedPowerupIds',
              message: 'selectedPowerupIds must be an array of powerup identifiers.',
              reason: 'invalid_type'
            }
          ],
          message: 'The selected powerup loadout is invalid.'
        });
      }

      const selectionLimit = readSelectionLimit(lobby);
      if (normalized.length > selectionLimit) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_SETTINGS, {
          fieldErrors: [
            {
              field: 'selectedPowerupIds',
              message: `At most ${selectionLimit} powerups can be selected for this lobby.`,
              reason: 'out_of_bounds'
            }
          ],
          message: 'The selected powerup loadout is invalid.'
        });
      }

      const unsupportedPowerupIds = normalized.filter(
        (powerupId) => !allowedPowerupIds.has(powerupId)
      );
      if (unsupportedPowerupIds.length > 0) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.INVALID_SETTINGS, {
          fieldErrors: [
            {
              field: 'selectedPowerupIds',
              message: `Unsupported powerups: ${[...new Set(unsupportedPowerupIds)].join(', ')}.`,
              reason: 'unsupported_value'
            }
          ],
          message: 'The selected powerup loadout is invalid.'
        });
      }

      selectedPowerupIdsByLobbyParticipant.set(
        toLoadoutKey(lobby.lobbyId, participant.participantId),
        [...normalized]
      );
      lobbyRepository.updateLobby(lobby.lobbyId, (currentLobby) => ({
        ...currentLobby,
        participants: currentLobby.participants.map((entry) => {
          if (entry.participantId !== participant.participantId) {
            return entry;
          }

          return {
            ...entry,
            selectedPowerupIds: [...normalized]
          };
        })
      }));

      return {
        ...createLoadoutState(lobby, participant.participantId),
        saveStatus: 'confirmed'
      };
    }
  };
}
