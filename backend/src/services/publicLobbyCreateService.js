/* Purpose: Create joinable UC-18 public lobbies when players choose to host one directly. */
import { randomUUID } from 'node:crypto';
import { PUBLIC_LOBBY_CONFIG } from '../config/publicLobbyConfig.js';
import { PRIVATE_LOBBY_POWERUP_OPTIONS } from '../config/lobby.js';
import {
  buildPublicLobbyPreferencesFingerprint,
  createLobbyAssignment,
  createLobbyStateSnapshot,
  createPublicLobbyParticipant,
  createPublicLobbyRecord,
  LOBBY_ASSIGNMENT_STATUS,
  normalizeMatchmakingPreferences
} from '../models/publicLobby.js';
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES
} from '../models/publicLobbyErrors.js';
import { createPublicLobbyStreamId } from './realtime/publicLobbyEvents.js';

function cloneValue(value) {
  return structuredClone(value);
}

function buildIdempotencyStorageKey(playerIdentity, idempotencyKey) {
  return `${playerIdentity}::${idempotencyKey}`;
}

function stablePlayerIdentity(player) {
  return player.role === 'guest_user'
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

function toPrematchParticipantRole(player) {
  return player.role === 'guest_user' ? 'guest_user' : 'registered_user';
}

const PUBLIC_LOBBY_PREMATCH_POWERUP_OPTION_BLUEPRINTS = Object.freeze(
  PRIVATE_LOBBY_POWERUP_OPTIONS.map((option) =>
    Object.freeze({
      description: option.description,
      displayName: option.displayName,
      powerupId: option.powerupId
    })
  )
);

/**
 * Create the public-lobby direct-create service.
 * @param {{
 *   clock?: { now: () => Date },
 *   lobbyIdService: ReturnType<import('./lobbyIdService.js').createLobbyIdService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null,
 *   publicLobbyEventsPublisher: ReturnType<import('./realtime/publicLobbyEvents.js').createPublicLobbyEventsPublisher>
 * }} options
 */
export function createPublicLobbyCreateService({
  clock = { now: () => new Date() },
  lobbyIdService,
  lobbyRepository,
  prematchPowerupLoadoutService = null,
  publicLobbyEventsPublisher
}) {
  const createAttemptsByIdempotencyKey = new Map();

  function isFresh(createdAt) {
    return (
      clock.now().getTime() - new Date(createdAt).getTime() <
      (PUBLIC_LOBBY_CONFIG.idempotencyWindowSeconds * 1000)
    );
  }

  function publishEvent(player, eventType, payload) {
    publicLobbyEventsPublisher.publish({
      eventType,
      payload,
      streamId: createPublicLobbyStreamId(player)
    });
  }

  function storeCreatedOutcome({
    createdAt,
    idempotencyKey,
    playerIdentity,
    preferencesFingerprint,
    response
  }) {
    if (!idempotencyKey) {
      return;
    }

    createAttemptsByIdempotencyKey.set(
      buildIdempotencyStorageKey(playerIdentity, idempotencyKey),
      {
        createdAt,
        fingerprint: preferencesFingerprint,
        response: cloneValue(response)
      }
    );
  }

  function findStoredCreatedOutcome({
    idempotencyKey,
    playerIdentity,
    preferencesFingerprint
  }) {
    if (!idempotencyKey) {
      return null;
    }

    const storedAttempt = createAttemptsByIdempotencyKey.get(
      buildIdempotencyStorageKey(playerIdentity, idempotencyKey)
    );
    if (!storedAttempt || !isFresh(storedAttempt.createdAt)) {
      return null;
    }

    if (storedAttempt.fingerprint !== preferencesFingerprint) {
      throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.DUPLICATE_REQUEST, {
        message:
          'The supplied Idempotency-Key was already used for different public-lobby creation preferences.'
      });
    }

    return cloneValue(storedAttempt.response);
  }

  return {
    createPublicLobby({ idempotencyKey = null, player, preferences }) {
      const normalizedPreferences = normalizeMatchmakingPreferences(preferences);
      const playerIdentity = stablePlayerIdentity(player);
      const preferencesFingerprint = buildPublicLobbyPreferencesFingerprint(
        normalizedPreferences
      );
      const storedOutcome = findStoredCreatedOutcome({
        idempotencyKey,
        playerIdentity,
        preferencesFingerprint
      });
      if (storedOutcome) {
        return storedOutcome;
      }

      let lobbyId;
      try {
        lobbyId = lobbyIdService.generateUniqueLobbyId({
          exists: (candidateLobbyId) => lobbyRepository.exists(candidateLobbyId)
        });
      } catch {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, {
          message: 'Unable to create a public lobby right now.'
        });
      }

      const createdAt = clock.now().toISOString();
      const participant = createPublicLobbyParticipant({
        displayName: player.displayName,
        joinedAt: createdAt,
        participantId: randomUUID(),
        playerId: playerIdentity,
        ready: false
      });
      const lobby = createPublicLobbyRecord({
        createdAt,
        lobbyId,
        participants: [participant],
        region: normalizedPreferences.region,
        settings: normalizedPreferences.settings,
        updatedAt: createdAt
      });
      const createdLobby = lobbyRepository.createLobby(lobby);

      if (!createdLobby) {
        throw createPublicLobbyError(PUBLIC_LOBBY_ERROR_CODES.SERVICE_UNAVAILABLE, {
          message: 'Unable to create a public lobby right now.'
        });
      }

      prematchPowerupLoadoutService?.ensureSetupSession({
        matchId: lobbyId,
        matchMode: 'public_lobby_standard',
        participantId: participant.playerId,
        participantRole: toPrematchParticipantRole(player),
        powerupOptionBlueprints: PUBLIC_LOBBY_PREMATCH_POWERUP_OPTION_BLUEPRINTS,
        selectionLimit: Number(createdLobby.settings?.powerupSlotsPerPlayer) || 3
      });

      const assignment = createLobbyAssignment({
        assignmentId: randomUUID(),
        assignedAt: createdAt,
        connectToken: `connect-${randomUUID()}`,
        expiresAt: new Date(
          clock.now().getTime() + (PUBLIC_LOBBY_CONFIG.idempotencyWindowSeconds * 1000)
        ).toISOString(),
        lobbyId,
        participantId: participant.participantId,
        playerId: playerIdentity,
        requestId: `create-${randomUUID()}`,
        status: LOBBY_ASSIGNMENT_STATUS.CONNECTED
      });
      const stateSnapshot = createLobbyStateSnapshot(createdLobby, {
        capturedAt: createdAt
      });
      const response = {
        assignment: {
          assignmentId: assignment.assignmentId,
          connectToken: assignment.connectToken,
          idempotencyWindowSeconds: PUBLIC_LOBBY_CONFIG.idempotencyWindowSeconds,
          lobbyId,
          participantId: participant.participantId,
          stateSnapshot
        },
        result: 'assigned'
      };

      storeCreatedOutcome({
        createdAt,
        idempotencyKey,
        playerIdentity,
        preferencesFingerprint,
        response
      });
      publishEvent(player, 'public_lobby.assigned', {
        assignmentId: assignment.assignmentId,
        lobbyId,
        participantId: participant.participantId,
        stateSnapshot
      });
      publishEvent(player, 'public_lobby.state_sync', {
        lobbyId,
        participants: stateSnapshot.participants,
        readyStatus: stateSnapshot.readyStatus,
        settings: stateSnapshot.settings,
        stateVersion: stateSnapshot.stateVersion
      });

      return response;
    }
  };
}
