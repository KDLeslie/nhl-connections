/* Purpose: Select compatible public lobbies and simulate retry or denial branches for UC-18. */
import { PUBLIC_LOBBY_CONFIG } from '../config/publicLobbyConfig.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../models/publicLobbyErrors.js';
import { PUBLIC_LOBBY_STATUS } from '../models/publicLobby.js';

function hasCapacity(lobby) {
  const currentPlayers = Number(lobby.currentPlayers);
  const maxPlayers = Number(lobby.maxPlayers);
  return currentPlayers < maxPlayers;
}

function listSortedRuleVariants(ruleVariants = []) {
  return [...ruleVariants].sort();
}

function selectableStatus(status) {
  return status === PUBLIC_LOBBY_STATUS.OPEN || status === PUBLIC_LOBBY_STATUS.FILLING;
}

/**
 * Create the public-lobby matchmaking service.
 * @param {{
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   testControls?: {
 *     publicLobbyLateJoinDenialsRemaining?: number,
 *     publicLobbyMatchmakingFailuresRemaining?: number,
 *     publicLobbyRaceToFullFailuresRemaining?: number
 *   }
 * }} options
 */
export function createMatchmakingService({
  lobbyRepository,
  testControls = {}
}) {
  function useFailureCounter(counterName) {
    if (Number(testControls[counterName] ?? 0) <= 0) {
      return false;
    }

    testControls[counterName] -= 1;
    return true;
  }

  function isCompatible(lobby, preferences) {
    return (
      lobby.visibility === 'public' &&
      selectableStatus(lobby.status) &&
      hasCapacity(lobby) &&
      lobby.region === preferences.region &&
      Number(lobby.settings?.maxPlayers) === Number(preferences.settings.maxPlayers) &&
      lobby.settings?.timerRules === preferences.settings.timerRules &&
      JSON.stringify(listSortedRuleVariants(lobby.settings?.ruleVariants)) ===
        JSON.stringify(listSortedRuleVariants(preferences.settings.ruleVariants))
    );
  }

  function listCompatibleLobbies(preferences) {
    return lobbyRepository
      .listPublicLobbies()
      .filter((lobby) => isCompatible(lobby, preferences))
      .sort((left, right) => {
        const createdAtDelta =
          new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime();

        if (createdAtDelta !== 0) {
          return createdAtDelta;
        }

        return Number(left.currentPlayers) - Number(right.currentPlayers);
      });
  }

  return {
    confirmLobbySelection(lobbyId) {
      const lobby = lobbyRepository.getLobby(lobbyId);
      if (!lobby) {
        return {
          kind: 'no_lobby'
        };
      }

      if (
        useFailureCounter('publicLobbyLateJoinDenialsRemaining') ||
        lobby.status === PUBLIC_LOBBY_STATUS.IN_PROGRESS
      ) {
        return {
          kind: 'late_join_denied',
          message: 'The selected public lobby already started and late join is disabled.'
        };
      }

      if (
        useFailureCounter('publicLobbyRaceToFullFailuresRemaining') ||
        !selectableStatus(lobby.status) ||
        !hasCapacity(lobby)
      ) {
        return {
          kind: 'retrying',
          message: 'The selected public lobby filled before your slot was confirmed.',
          retryAfterSeconds: PUBLIC_LOBBY_CONFIG.retryAfterSeconds
        };
      }

      return {
        kind: 'ready',
        lobby
      };
    },
    findCompatibleLobby({ preferences }) {
      if (useFailureCounter('publicLobbyMatchmakingFailuresRemaining')) {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE);
      }

      return listCompatibleLobbies(preferences)[0] ?? null;
    },
    isCompatible,
    listCompatibleLobbies
  };
}
