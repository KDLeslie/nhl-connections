/* Purpose: Start private-lobby matches and seed authoritative runtime turn state. */
import { LOBBY_ERROR_CODES, LOBBY_STATUS } from '../types/lobby.js';

const DEFAULT_STARTING_PLAYER_ID = '8478402';
const DEFAULT_STARTING_TURN_ID = 'turn-1';
const GUEST_PLAYER_ID_PREFIX = 'guest:';

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function toMatchParticipant(participant) {
  if (participant.accountId) {
    return {
      accountId: participant.accountId,
      participantId: participant.participantId,
      role: 'registered_user'
    };
  }

  if (typeof participant.playerId === 'string' && participant.playerId.startsWith(GUEST_PLAYER_ID_PREFIX)) {
    return {
      guestSessionId: participant.playerId.slice(GUEST_PLAYER_ID_PREFIX.length),
      participantId: participant.participantId,
      role: 'guest_user'
    };
  }

  return {
    participantId: participant.participantId,
    role: 'guest_user'
  };
}

function resolveStartingPlayerId(playerRelationshipRepository) {
  if (typeof playerRelationshipRepository?.listRelationships !== 'function') {
    return DEFAULT_STARTING_PLAYER_ID;
  }

  const activeRelationships = playerRelationshipRepository.listRelationships();
  if (!Array.isArray(activeRelationships) || activeRelationships.length === 0) {
    return DEFAULT_STARTING_PLAYER_ID;
  }

  const defaultPlayerHasRelationship = activeRelationships.some(
    (relationship) =>
      relationship?.playerAId === DEFAULT_STARTING_PLAYER_ID ||
      relationship?.playerBId === DEFAULT_STARTING_PLAYER_ID
  );
  if (defaultPlayerHasRelationship) {
    return DEFAULT_STARTING_PLAYER_ID;
  }

  const fallbackRelationship = activeRelationships.find(
    (relationship) =>
      typeof relationship?.playerAId === 'string' && relationship.playerAId.trim().length > 0
  );

  return fallbackRelationship?.playerAId ?? DEFAULT_STARTING_PLAYER_ID;
}

/**
 * Create the private-lobby start-match orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   playerRelationshipRepository?: { listRelationships: () => Array<{ playerAId?: string, playerBId?: string }> }
 * }} options
 */
export function createPrivateLobbyStartService({
  clock,
  errorCatalog,
  lobbyConnectionService,
  lobbyEventsPublisher,
  lobbyRepository,
  matchRuntimeService,
  playerRelationshipRepository
}) {
  function getLobbyOrThrow(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== 'private') {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  function ensureMatchRuntime(lobby) {
    const existingMatch = matchRuntimeService.getMatch(lobby.lobbyId);
    if (existingMatch) {
      return existingMatch;
    }

    const activeParticipants = listActiveParticipants(lobby).map(toMatchParticipant);
    return matchRuntimeService.createMatch({
      activeTurnParticipantId: lobby.hostParticipantId,
      currentPlayerId: resolveStartingPlayerId(playerRelationshipRepository),
      matchId: lobby.lobbyId,
      participants: activeParticipants,
      turnId: DEFAULT_STARTING_TURN_ID,
      turnSequence: 1
    });
  }

  return {
    startMatch({ lobbyId, sessionAccountId }) {
      const lobby = getLobbyOrThrow(lobbyId);
      lobbyConnectionService.assertLobbyIsRecoverable(lobby);

      if (lobby.hostAccountId !== sessionAccountId) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_START_FORBIDDEN);
      }

      if (
        lobby.status !== LOBBY_STATUS.ACTIVE ||
        !lobby.connectedAt ||
        listActiveParticipants(lobby).length < 2
      ) {
        throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_READY);
      }

      if (lobby.matchStartedAt) {
        ensureMatchRuntime(lobby);
        return lobby;
      }

      const startedAt = clock.now().toISOString();
      const startedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        matchStartedAt: startedAt,
        status: LOBBY_STATUS.ACTIVE
      }));

      ensureMatchRuntime(startedLobby);
      lobbyEventsPublisher.publish({
        eventType: 'lobby.match_started',
        lobbyId,
        payload: {
          lobbyId,
          startedAt
        }
      });

      return startedLobby;
    }
  };
}
