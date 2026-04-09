/* Purpose: Create public-lobby style matches for ranked matchmaking assignments. */
import { randomUUID } from 'node:crypto';
import { PUBLIC_LOBBY_CONFIG } from '../../config/publicLobbyConfig.js';
import {
  createPublicLobbyParticipant,
  createPublicLobbyRecord,
  PUBLIC_LOBBY_STATUS
} from '../../models/publicLobby.js';
import { resolveRegisteredPlayerDisplayName } from '../registeredPlayerDisplayName.js';

const ACCOUNT_PLAYER_ID_PREFIX = 'account:';
const ACCOUNT_PLAYER_ID_PREFIX_REGEX = new RegExp(`^${ACCOUNT_PLAYER_ID_PREFIX}`);
const DEFAULT_RANKED_MAX_PLAYERS = 2;

function cloneValue(value) {
  return structuredClone(value);
}

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function resolveDisplayName(playerId, playerAccountModel) {
  const normalizedPlayerId = normalizeOptionalString(playerId);
  if (!normalizedPlayerId) {
    return 'Player';
  }

  const strippedPlayerId = normalizedPlayerId.replace(ACCOUNT_PLAYER_ID_PREFIX_REGEX, '');
  const hasAccountPrefix = ACCOUNT_PLAYER_ID_PREFIX_REGEX.test(normalizedPlayerId);
  const fallback = [normalizedPlayerId, strippedPlayerId][Number(hasAccountPrefix)];
  const accountId = normalizeOptionalString([null, strippedPlayerId][Number(hasAccountPrefix)]);
  // Prefer username for ranked matches (avoid leaking internal account ids to the UI).
  return resolveRegisteredPlayerDisplayName({
    accountId,
    // When account lookups are unavailable (for example in unit tests), fall back to the raw
    // account id (or the original player id when not prefixed) so behavior stays deterministic.
    fallback,
    playerAccountModel
  });
}

function buildParticipant({ joinedAt, playerId, playerAccountModel }) {
  return createPublicLobbyParticipant({
    displayName: resolveDisplayName(playerId, playerAccountModel),
    joinedAt,
    participantId: randomUUID(),
    playerId,
    ready: false
  });
}

function mapParticipantsByPlayerId(lobby) {
  return new Map(
    (lobby?.participants ?? [])
      .filter((participant) => typeof participant?.playerId === 'string')
      .map((participant) => [participant.playerId, participant])
  );
}

/**
 * Create ranked match orchestration helpers.
 * @param {{
 *   clock: { now: () => Date },
 *   joinAttemptService: ReturnType<import('../joinAttemptService.js').createJoinAttemptService>,
 *   lobbyRepository: ReturnType<import('../lobbyRepository.js').createLobbyRepository>
 * }} options
 */
export function createRankedMatchmakingMatchService({
  clock,
  joinAttemptService,
  lobbyRepository,
  playerAccountModel = {
    findById() {
      return null;
    }
  }
}) {
  function ensureLobby({ matchId, playerIds }) {
    const existingLobby = lobbyRepository.getLobby(matchId);
    if (existingLobby) {
      if (existingLobby.visibility !== 'public') {
        return null;
      }

      let lobby = existingLobby;
      if (existingLobby.matchMode !== 'ranked') {
        const updatedLobby = lobbyRepository.updateLobby(matchId, (currentLobby) => ({
          ...currentLobby,
          matchMode: 'ranked'
        }));
        if (updatedLobby) {
          lobby = updatedLobby;
        }
      }

      const participantsByPlayerId = mapParticipantsByPlayerId(lobby);
      const missingPlayerIds = playerIds.filter((playerId) => !participantsByPlayerId.has(playerId));

      if (missingPlayerIds.length === 0) {
        return lobby;
      }

      const joinedAt = clock.now().toISOString();
      const newParticipants = missingPlayerIds.map((playerId) =>
        buildParticipant({ joinedAt, playerId, playerAccountModel })
      );
      const updatedLobby = lobbyRepository.updateLobby(matchId, (currentLobby) => ({
        ...currentLobby,
        currentPlayers: (currentLobby.currentPlayers ?? currentLobby.participants.length) + newParticipants.length,
        participants: [...currentLobby.participants, ...newParticipants],
        readyStatus: newParticipants.reduce(
          (readyStatus, participant) => ({
            ...readyStatus,
            [participant.participantId]: false
          }),
          { ...(currentLobby.readyStatus ?? {}) }
        ),
        stateVersion: Number(currentLobby.stateVersion) + 1,
        updatedAt: joinedAt
      }));

      return updatedLobby ?? lobby;
    }

    const createdAt = clock.now().toISOString();
    const participants = playerIds.map((playerId) =>
      buildParticipant({ joinedAt: createdAt, playerId, playerAccountModel })
    );
    const lobby = {
      ...createPublicLobbyRecord({
      createdAt,
      lobbyId: matchId,
      participants,
      settings: {
        ...PUBLIC_LOBBY_CONFIG.defaultPreferences.settings,
        maxPlayers: DEFAULT_RANKED_MAX_PLAYERS
      },
      status: PUBLIC_LOBBY_STATUS.OPEN,
      updatedAt: createdAt
      }),
      matchMode: 'ranked'
    };

    return lobbyRepository.createLobby({
      ...lobby,
      matchMode: 'ranked'
    });
  }

  return {
    ensureMatch({ matchId, playerIds }) {
      if (!matchId || !Array.isArray(playerIds) || playerIds.length === 0) {
        return null;
      }

      try {
        const lobby = ensureLobby({
          matchId,
          playerIds
        });
        if (!lobby) {
          return null;
        }

        joinAttemptService.synchronizePublicLobbyLifecycle({
          lobbyId: lobby.lobbyId,
          resetCountdown: true
        });

        const participantsByPlayerId = mapParticipantsByPlayerId(
          lobbyRepository.getLobby(matchId) ?? lobby
        );
        const participantIdByPlayerId = {};
        for (const playerId of playerIds) {
          const participant = participantsByPlayerId.get(playerId);
          if (participant?.participantId) {
            participantIdByPlayerId[playerId] = participant.participantId;
          }
        }

        return {
          lobbyId: lobby.lobbyId,
          participantIdByPlayerId: cloneValue(participantIdByPlayerId)
        };
      } catch {
        return null;
      }
    }
  };
}
