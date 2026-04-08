/* Purpose: Orchestrate UC-18 public-lobby deduplication, assignment, state sync, and cleanup. */
import { createHash, randomInt, randomUUID } from "node:crypto";
import {
  PUBLIC_LOBBY_CONFIG,
  PUBLIC_LOBBY_OPTIONS,
} from "../config/publicLobbyConfig.js";
import { PRIVATE_LOBBY_POWERUP_OPTIONS } from "../config/lobby.js";
import {
  buildPublicLobbyPreferencesFingerprint,
  createJoinAttemptRecord,
  createLobbyAssignment,
  createLobbyStateSnapshot,
  createMatchmakingRequest,
  createPublicLobbyParticipant,
  JOIN_ATTEMPT_OUTCOMES,
  LOBBY_ASSIGNMENT_STATUS,
  MATCHMAKING_REQUEST_STATUS,
  normalizeMatchmakingPreferences,
  PUBLIC_LOBBY_STATUS,
} from "../models/publicLobby.js";
import {
  createPublicLobbyError,
  PUBLIC_LOBBY_ERROR_CODES,
} from "../models/publicLobbyErrors.js";
import { SETUP_WINDOW_STATE } from "../models/matchSetup/upcomingMatchSetupSession.js";
import { createPublicLobbyStreamId } from "./realtime/publicLobbyEvents.js";

function cloneValue(value) {
  return structuredClone(value);
}

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function buildIdempotencyStorageKey(playerIdentity, idempotencyKey) {
  return `${playerIdentity}::${idempotencyKey}`;
}

function buildOutcomeStorageKey(playerIdentity, preferencesFingerprint) {
  return createHash("sha256")
    .update(`${playerIdentity}:${preferencesFingerprint}`)
    .digest("hex");
}

function stablePlayerIdentity(player) {
  return player.role === "guest_user"
    ? `guest:${player.guestSessionId}`
    : `account:${player.accountId}`;
}

const DEFAULT_STARTING_PLAYER_ID = "8478402";
const DEFAULT_STARTING_TURN_ID = "turn-1";
const GUEST_PLAYER_ID_PREFIX = "guest:";
const ACCOUNT_PLAYER_ID_PREFIX = "account:";
const DEFAULT_PUBLIC_LOBBY_MINIMUM_PLAYERS_TO_START = 2;
const DEFAULT_PUBLIC_LOBBY_AUTO_START_COUNTDOWN_SECONDS = 20;
const DEFAULT_PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER = 3;
const PUBLIC_LOBBY_PREMATCH_POWERUP_OPTION_BLUEPRINTS = Object.freeze(
  PRIVATE_LOBBY_POWERUP_OPTIONS.map((option) =>
    Object.freeze({
      description: option.description,
      displayName: option.displayName,
      powerupId: option.powerupId,
    }),
  ),
);
const JOIN_ANY_PUBLIC_LOBBY_FINGERPRINT = "join-any-public-lobby";

function toMatchParticipant(participant) {
  const displayNameField = typeof participant.displayName === 'string' && participant.displayName.trim().length > 0
    ? { displayName: participant.displayName.trim() }
    : {};

  if (
    typeof participant.playerId === "string" &&
    participant.playerId.startsWith(ACCOUNT_PLAYER_ID_PREFIX)
  ) {
    return {
      accountId: participant.playerId.slice(ACCOUNT_PLAYER_ID_PREFIX.length),
      participantId: participant.participantId,
      role: "registered_user",
      ...displayNameField
    };
  }

  if (
    typeof participant.playerId === "string" &&
    participant.playerId.startsWith(GUEST_PLAYER_ID_PREFIX)
  ) {
    return {
      guestSessionId: participant.playerId.slice(GUEST_PLAYER_ID_PREFIX.length),
      participantId: participant.participantId,
      role: "guest_user",
      ...displayNameField
    };
  }

  return {
    participantId: participant.participantId,
    role: "guest_user",
    ...displayNameField
  };
}

function readConfirmedSelectedPowerupIds({
  lobbyId,
  participant,
  prematchPowerupLoadoutService,
}) {
  if (typeof prematchPowerupLoadoutService?.getDebugSnapshot !== "function") {
    return [];
  }

  const participantId = toPrematchParticipantIdentity(participant);
  if (!participantId) {
    return [];
  }

  const snapshot = prematchPowerupLoadoutService.getDebugSnapshot({
    matchId: lobbyId,
    participantId,
  });
  const selectedPowerupIds =
    snapshot?.currentConfirmedLoadout?.selectedPowerupIds;
  if (!Array.isArray(selectedPowerupIds)) {
    return [];
  }

  return selectedPowerupIds
    .filter((value) => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());
}

function toPrematchParticipantIdentity(participant) {
  if (typeof participant.playerId !== "string") {
    return null;
  }

  const normalizedPlayerId = participant.playerId.trim();
  return normalizedPlayerId.length > 0 ? normalizedPlayerId : null;
}

function toPrematchParticipantRole(participant) {
  if (
    typeof participant.playerId === "string" &&
    participant.playerId.startsWith(ACCOUNT_PLAYER_ID_PREFIX)
  ) {
    return "registered_user";
  }

  if (
    typeof participant.playerId === "string" &&
    participant.playerId.startsWith(GUEST_PLAYER_ID_PREFIX)
  ) {
    return "guest_user";
  }

  return null;
}

function resolveStartingPlayerId({
  playerRelationshipRepository,
  randomIntImplementation,
}) {
  if (
    typeof playerRelationshipRepository?.getRandomCanonicalPlayerId ===
    "function"
  ) {
    const randomCanonicalPlayerId =
      playerRelationshipRepository.getRandomCanonicalPlayerId({
        randomIntImplementation,
      });
    if (
      typeof randomCanonicalPlayerId === "string" &&
      randomCanonicalPlayerId.trim().length > 0
    ) {
      return randomCanonicalPlayerId.trim();
    }
  }

  if (typeof playerRelationshipRepository?.listRelationships === "function") {
    const candidatePlayerIds = playerRelationshipRepository
      .listRelationships()
      .flatMap((relationship) => [
        relationship?.playerAId,
        relationship?.playerBId,
      ])
      .filter(
        (playerId) =>
          typeof playerId === "string" && playerId.trim().length > 0,
      )
      .map((playerId) => playerId.trim());

    if (candidatePlayerIds.length === 1) {
      return candidatePlayerIds[0];
    }

    if (candidatePlayerIds.length > 1) {
      const nextRandomIndex =
        typeof randomIntImplementation === "function"
          ? randomIntImplementation(candidatePlayerIds.length)
          : null;
      const normalizedIndex =
        Number.isInteger(nextRandomIndex) &&
        nextRandomIndex >= 0 &&
        nextRandomIndex < candidatePlayerIds.length
          ? nextRandomIndex
          : 0;
      return candidatePlayerIds[normalizedIndex];
    }
  }

  return DEFAULT_STARTING_PLAYER_ID;
}

/**
 * Create the public-lobby join-attempt service.
 * @param {{
 *   clock?: { now: () => Date },
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchRuntimeService?: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   matchmakingService: ReturnType<import('./matchmakingService.js').createMatchmakingService>,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null,
 *   playerRelationshipRepository?: { listRelationships: () => Array<{ playerAId?: string, playerBId?: string }> },
 *   publicLobbyConfig?: Partial<{
 *     autoStart: Partial<{ minimumPlayers: number, countdownSeconds: number }>,
 *     defaultPreferences: Partial<{ settings: Partial<{ powerupSlotsPerPlayer: number }> }>,
 *     idempotencyWindowSeconds: number
 *   }>,
 *   publicLobbyEventsPublisher: ReturnType<import('./realtime/publicLobbyEvents.js').createPublicLobbyEventsPublisher>,
 *   realtimeMatchService?: ReturnType<import('./realtime/realtimeMatchService.js').createRealtimeMatchService> | null,
 *   randomIntImplementation?: (maxExclusive: number) => number,
 *   testControls?: {
 *     publicLobbyRealtimeFailuresRemaining?: number
 *   }
 * }} options
 */
export function createJoinAttemptService({
  clock = { now: () => new Date() },
  lobbyRepository,
  matchRuntimeService = null,
  matchmakingService,
  prematchPowerupLoadoutService = null,
  playerRelationshipRepository = null,
  publicLobbyConfig = PUBLIC_LOBBY_CONFIG,
  publicLobbyEventsPublisher,
  realtimeMatchService = null,
  randomIntImplementation = randomInt,
  testControls = {},
}) {
  const assignmentsById = new Map();
  const joinAttemptsByIdempotencyKey = new Map();
  const joinAttemptsByOutcome = new Map();
  const matchmakingRequestsById = new Map();
  const publicLobbyMinimumPlayersToStart = Number(
    publicLobbyConfig?.autoStart?.minimumPlayers ??
      DEFAULT_PUBLIC_LOBBY_MINIMUM_PLAYERS_TO_START,
  );
  const publicLobbyAutoStartCountdownSeconds = Number(
    publicLobbyConfig?.autoStart?.countdownSeconds ??
      DEFAULT_PUBLIC_LOBBY_AUTO_START_COUNTDOWN_SECONDS,
  );
  const publicLobbyDefaultPowerupSlotsPerPlayer = Number(
    publicLobbyConfig?.defaultPreferences?.settings?.powerupSlotsPerPlayer ??
      DEFAULT_PUBLIC_LOBBY_POWERUP_SLOTS_PER_PLAYER,
  );
  const idempotencyWindowSeconds = Number(
    publicLobbyConfig?.idempotencyWindowSeconds ??
      PUBLIC_LOBBY_CONFIG.idempotencyWindowSeconds,
  );

  function isFresh(createdAt) {
    return (
      clock.now().getTime() - new Date(createdAt).getTime() <
      idempotencyWindowSeconds * 1000
    );
  }

  function mapNoLobbyResponse() {
    return {
      message: "No compatible public lobby is available right now.",
      options: [...PUBLIC_LOBBY_OPTIONS],
      result: JOIN_ATTEMPT_OUTCOMES.NO_LOBBY,
    };
  }

  function ensureRealtimeMatchRuntime({
    matchId,
    participants,
    turnOwnerParticipantId,
    turnTimerSeconds,
  }) {
    if (
      !realtimeMatchService ||
      typeof realtimeMatchService.getMatch !== "function" ||
      typeof realtimeMatchService.createMatch !== "function"
    ) {
      return;
    }

    let hasMatch = false;
    try {
      realtimeMatchService.getMatch(matchId);
      hasMatch = true;
    } catch {
      hasMatch = false;
    }

    if (hasMatch) {
      return;
    }

    realtimeMatchService.createMatch({
      matchId,
      participants,
      turnOwnerParticipantId,
      timerRemainingMs: Math.max(
        0,
        Math.round((turnTimerSeconds ?? 30) * 1000),
      ),
    });
  }

  function mapRetryingResponse(retryAfterSeconds) {
    return {
      message:
        "The selected public lobby filled before your slot was confirmed.",
      result: JOIN_ATTEMPT_OUTCOMES.RETRYING,
      retryAfterSeconds,
    };
  }

  function mapLateJoinDeniedResponse() {
    return {
      message:
        "The selected public lobby already started and late join is disabled.",
      result: JOIN_ATTEMPT_OUTCOMES.LATE_JOIN_DENIED,
    };
  }

  function publishEvent(player, eventType, payload) {
    publicLobbyEventsPublisher.publish({
      eventType,
      payload,
      streamId: createPublicLobbyStreamId(player),
    });
  }

  function shouldFailRealtimeConnect() {
    if (Number(testControls.publicLobbyRealtimeFailuresRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.publicLobbyRealtimeFailuresRemaining -= 1;
    return true;
  }

  function storeOutcome({
    createdAt,
    idempotencyKey,
    playerIdentity,
    preferencesFingerprint,
    response,
  }) {
    const joinAttempt = createJoinAttemptRecord({
      attemptKey: buildOutcomeStorageKey(
        playerIdentity,
        preferencesFingerprint,
      ),
      createdAt,
      lastAssignmentId: response.assignment?.assignmentId ?? null,
      lastOutcome: response.result,
      playerId: playerIdentity,
      response,
    });

    joinAttemptsByOutcome.set(joinAttempt.attemptKey, joinAttempt);
    if (idempotencyKey) {
      joinAttemptsByIdempotencyKey.set(
        buildIdempotencyStorageKey(playerIdentity, idempotencyKey),
        {
          createdAt,
          fingerprint: preferencesFingerprint,
          response: cloneValue(response),
        },
      );
    }
  }

  function findStoredOutcome({
    idempotencyKey,
    playerIdentity,
    preferencesFingerprint,
  }) {
    if (idempotencyKey) {
      const keyedAttempt = joinAttemptsByIdempotencyKey.get(
        buildIdempotencyStorageKey(playerIdentity, idempotencyKey),
      );
      if (keyedAttempt && isFresh(keyedAttempt.createdAt)) {
        if (keyedAttempt.fingerprint !== preferencesFingerprint) {
          throw createPublicLobbyError(
            PUBLIC_LOBBY_ERROR_CODES.DUPLICATE_REQUEST,
            {
              message:
                "The supplied Idempotency-Key was already used for different matchmaking preferences.",
            },
          );
        }

        return cloneValue(keyedAttempt.response);
      }
    }

    const joinAttempt = joinAttemptsByOutcome.get(
      buildOutcomeStorageKey(playerIdentity, preferencesFingerprint),
    );
    if (joinAttempt && isFresh(joinAttempt.createdAt)) {
      return cloneValue(joinAttempt.response);
    }

    return null;
  }

  function readPublicLobbyPowerupSelectionLimit(lobby) {
    const configuredSelectionLimit = Number(
      lobby.settings?.powerupSlotsPerPlayer,
    );
    if (
      Number.isInteger(configuredSelectionLimit) &&
      configuredSelectionLimit > 0
    ) {
      return configuredSelectionLimit;
    }

    return publicLobbyDefaultPowerupSlotsPerPlayer;
  }

  function ensurePrematchSetupForLobbyParticipants(
    lobby,
    { lockSetupWindow = false } = {},
  ) {
    if (!prematchPowerupLoadoutService) {
      return;
    }

    const selectionLimit = readPublicLobbyPowerupSelectionLimit(lobby);
    for (const participant of listActiveParticipants(lobby)) {
      const participantId = toPrematchParticipantIdentity(participant);
      const participantRole = toPrematchParticipantRole(participant);
      if (!participantId || !participantRole) {
        continue;
      }

      prematchPowerupLoadoutService.ensureSetupSession({
        matchId: lobby.lobbyId,
        matchMode: "public_lobby_standard",
        participantId,
        participantRole,
        powerupOptionBlueprints:
          PUBLIC_LOBBY_PREMATCH_POWERUP_OPTION_BLUEPRINTS,
        selectionLimit,
        setupWindowState: lockSetupWindow
          ? SETUP_WINDOW_STATE.LOCKED
          : SETUP_WINDOW_STATE.OPEN,
      });

      if (lockSetupWindow) {
        prematchPowerupLoadoutService.setSetupWindowState({
          matchId: lobby.lobbyId,
          participantId,
          setupWindowState: SETUP_WINDOW_STATE.LOCKED,
        });
        prematchPowerupLoadoutService.recordMatchStartLoadoutAssignment({
          matchId: lobby.lobbyId,
          participantId,
        });
      }
    }
  }

  function assignPlayerToLobby({ lobby, player, requestId }) {
    const joinedAt = clock.now().toISOString();
    const participant = createPublicLobbyParticipant({
      displayName: player.displayName,
      joinedAt,
      participantId: randomUUID(),
      playerId: stablePlayerIdentity(player),
      ready: false,
    });
    const updatedLobby = lobbyRepository.updateLobby(
      lobby.lobbyId,
      (currentLobby) => {
        const activeParticipants = listActiveParticipants(currentLobby);
        const nextCurrentPlayers = activeParticipants.length + 1;

        return {
          ...currentLobby,
          currentPlayers: nextCurrentPlayers,
          participants: [...currentLobby.participants, participant],
          readyStatus: {
            ...currentLobby.readyStatus,
            [participant.participantId]: false,
          },
          stateVersion: Number(currentLobby.stateVersion) + 1,
          status: currentLobby.status,
          updatedAt: joinedAt,
        };
      },
    );

    if (!updatedLobby) {
      return null;
    }

    const assignment = createLobbyAssignment({
      assignmentId: randomUUID(),
      assignedAt: joinedAt,
      connectToken: `connect-${randomUUID()}`,
      expiresAt: new Date(
        clock.now().getTime() + idempotencyWindowSeconds * 1000,
      ).toISOString(),
      lobbyId: updatedLobby.lobbyId,
      participantId: participant.participantId,
      playerId: stablePlayerIdentity(player),
      requestId,
      status: LOBBY_ASSIGNMENT_STATUS.CONNECTED,
    });
    const synchronizedLobby = synchronizePublicLobbyLifecycle({
      lobbyId: updatedLobby.lobbyId,
      resetCountdown: true,
    });
    ensurePrematchSetupForLobbyParticipants(synchronizedLobby ?? updatedLobby);

    assignmentsById.set(assignment.assignmentId, cloneValue(assignment));
    return {
      assignment,
      participant,
      updatedLobby: synchronizedLobby ?? updatedLobby,
    };
  }

  function ensurePublicMatchRuntime(lobby) {
    if (
      typeof matchRuntimeService?.getMatch !== "function" ||
      typeof matchRuntimeService?.createMatch !== "function"
    ) {
      return;
    }

    if (matchRuntimeService.getMatch(lobby.lobbyId)) {
      return;
    }

    const participants = listActiveParticipants(lobby).map((participant) => ({
      ...toMatchParticipant(participant),
      selectedPowerupIds: readConfirmedSelectedPowerupIds({
        lobbyId: lobby.lobbyId,
        participant,
        prematchPowerupLoadoutService,
      }),
    }));
    if (participants.length < 2) {
      return;
    }

    let match = matchRuntimeService.getMatch(lobby.lobbyId);
    if (!match) {
      const settingsSnapshot = {
        ...structuredClone(lobby.settings ?? {}),
        maxPlayers: Number(lobby.settings?.maxPlayers) || participants.length,
        powerupSlotsPerPlayer: readPublicLobbyPowerupSelectionLimit(lobby),
      };

      match = matchRuntimeService.createMatch({
        activeTurnParticipantId: participants[0].participantId,
        currentPlayerId: resolveStartingPlayerId({
          playerRelationshipRepository,
          randomIntImplementation,
        }),
        matchId: lobby.lobbyId,
        matchMode: lobby.matchMode === "ranked" ? "ranked" : "non_ranked",
        participants,
        privacyRestricted: false,
        settingsSnapshot,
        turnId: DEFAULT_STARTING_TURN_ID,
        turnSequence: 1,
      });
      ensurePrematchSetupForLobbyParticipants(lobby, {
        lockSetupWindow: true,
      });
    }

    const realtimeParticipants = match.participants ?? participants;
    ensureRealtimeMatchRuntime({
      matchId: lobby.lobbyId,
      participants: realtimeParticipants,
      turnOwnerParticipantId:
        match.activeTurnParticipantId ??
        realtimeParticipants[0]?.participantId ??
        participants[0].participantId,
      turnTimerSeconds: match.turnTimerSeconds ?? 30,
    });
  }

  function cleanupFailedAssignment(assignment, participantId) {
    const updatedLobby = lobbyRepository.updateLobby(
      assignment.lobbyId,
      (currentLobby) => {
        const nextParticipants = currentLobby.participants.filter(
          (participant) => participant.participantId !== participantId,
        );
        const nextReadyStatus = {
          ...currentLobby.readyStatus,
        };
        delete nextReadyStatus[participantId];

        return {
          ...currentLobby,
          currentPlayers: nextParticipants.filter(
            (participant) => !participant.removedAt,
          ).length,
          participants: nextParticipants,
          readyStatus: nextReadyStatus,
          stateVersion: Number(currentLobby.stateVersion) + 1,
          status: currentLobby.status,
          updatedAt: clock.now().toISOString(),
        };
      },
    );

    if (!updatedLobby) {
      return;
    }

    synchronizePublicLobbyLifecycle({
      lobbyId: assignment.lobbyId,
    });
  }

  function synchronizePublicLobbyLifecycle({
    lobbyId,
    resetCountdown = false,
  }) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== "public") {
      return null;
    }

    if (lobby.status === PUBLIC_LOBBY_STATUS.IN_PROGRESS) {
      ensurePublicMatchRuntime(lobby);
      return lobby;
    }

    const now = clock.now();
    const nowIso = now.toISOString();
    const nowMilliseconds = now.getTime();
    const activeParticipants = listActiveParticipants(lobby);
    const activePlayerCount = activeParticipants.length;
    const configuredMaxPlayers = Number(
      lobby.maxPlayers ??
        lobby.settings?.maxPlayers ??
        PUBLIC_LOBBY_CONFIG.defaultPreferences.settings.maxPlayers,
    );
    const countdownDurationSeconds = Number(
      lobby.autoStartCountdownDurationSeconds ??
        publicLobbyAutoStartCountdownSeconds,
    );
    const existingCountdownExpiresAtMilliseconds =
      typeof lobby.autoStartCountdownExpiresAt === "string"
        ? new Date(lobby.autoStartCountdownExpiresAt).getTime()
        : NaN;
    const hasActiveCountdown = Number.isFinite(
      existingCountdownExpiresAtMilliseconds,
    );
    let nextStatus = lobby.status;
    let nextCountdownStartedAt = lobby.autoStartCountdownStartedAt ?? null;
    let nextCountdownExpiresAt = lobby.autoStartCountdownExpiresAt ?? null;

    if (
      activePlayerCount >= configuredMaxPlayers &&
      activePlayerCount >= publicLobbyMinimumPlayersToStart
    ) {
      nextStatus = PUBLIC_LOBBY_STATUS.IN_PROGRESS;
      nextCountdownStartedAt = null;
      nextCountdownExpiresAt = null;
    } else if (activePlayerCount < publicLobbyMinimumPlayersToStart) {
      nextStatus = PUBLIC_LOBBY_STATUS.OPEN;
      nextCountdownStartedAt = null;
      nextCountdownExpiresAt = null;
    } else if (resetCountdown || !hasActiveCountdown) {
      nextStatus = PUBLIC_LOBBY_STATUS.FILLING;
      nextCountdownStartedAt = nowIso;
      nextCountdownExpiresAt = new Date(
        nowMilliseconds + countdownDurationSeconds * 1000,
      ).toISOString();
    } else if (existingCountdownExpiresAtMilliseconds <= nowMilliseconds) {
      nextStatus = PUBLIC_LOBBY_STATUS.IN_PROGRESS;
      nextCountdownStartedAt = null;
      nextCountdownExpiresAt = null;
    } else {
      nextStatus = PUBLIC_LOBBY_STATUS.FILLING;
    }

    const hasChanged =
      lobby.status !== nextStatus ||
      (lobby.autoStartCountdownStartedAt ?? null) !== nextCountdownStartedAt ||
      (lobby.autoStartCountdownExpiresAt ?? null) !== nextCountdownExpiresAt;

    if (!hasChanged) {
      return lobby;
    }

    const synchronizedLobby = lobbyRepository.updateLobby(
      lobbyId,
      (currentLobby) => ({
        ...currentLobby,
        autoStartCountdownDurationSeconds: countdownDurationSeconds,
        autoStartCountdownExpiresAt: nextCountdownExpiresAt,
        autoStartCountdownStartedAt: nextCountdownStartedAt,
        currentPlayers: listActiveParticipants(currentLobby).length,
        stateVersion: Number(currentLobby.stateVersion) + 1,
        status: nextStatus,
        updatedAt: nowIso,
      }),
    );

    if (synchronizedLobby?.status === PUBLIC_LOBBY_STATUS.IN_PROGRESS) {
      ensurePublicMatchRuntime(synchronizedLobby);
    }

    return synchronizedLobby;
  }

  return {
    clearPlayerState({ player }) {
      const playerIdentity = stablePlayerIdentity(player);

      for (const [assignmentId, assignment] of assignmentsById.entries()) {
        if (assignment.playerId === playerIdentity) {
          assignmentsById.delete(assignmentId);
        }
      }

      for (const [storageKey] of joinAttemptsByIdempotencyKey.entries()) {
        if (storageKey.startsWith(`${playerIdentity}::`)) {
          joinAttemptsByIdempotencyKey.delete(storageKey);
        }
      }

      for (const [attemptKey, joinAttempt] of joinAttemptsByOutcome.entries()) {
        if (joinAttempt.playerId === playerIdentity) {
          joinAttemptsByOutcome.delete(attemptKey);
        }
      }

      for (const [requestId, request] of matchmakingRequestsById.entries()) {
        if (request.playerId === playerIdentity) {
          matchmakingRequestsById.delete(requestId);
        }
      }
    },
    findAssignment(assignmentId) {
      const assignment = assignmentsById.get(assignmentId);
      return assignment ? cloneValue(assignment) : null;
    },
    listAssignments() {
      return [...assignmentsById.values()].map(cloneValue);
    },
    listMatchmakingRequests() {
      return [...matchmakingRequestsById.values()].map(cloneValue);
    },
    synchronizePublicLobbyLifecycle({ lobbyId, resetCountdown = false }) {
      return synchronizePublicLobbyLifecycle({
        lobbyId,
        resetCountdown,
      });
    },
    joinPublicLobby({ idempotencyKey = null, player, preferences }) {
      const hasExplicitPreferences = preferences != null;
      const normalizedPreferences = hasExplicitPreferences
        ? normalizeMatchmakingPreferences(preferences)
        : null;
      const requestPreferences =
        normalizedPreferences ?? normalizeMatchmakingPreferences();
      const playerIdentity = stablePlayerIdentity(player);
      const preferencesFingerprint = normalizedPreferences
        ? buildPublicLobbyPreferencesFingerprint(normalizedPreferences)
        : JOIN_ANY_PUBLIC_LOBBY_FINGERPRINT;
      const storedOutcome = findStoredOutcome({
        idempotencyKey,
        playerIdentity,
        preferencesFingerprint,
      });
      if (storedOutcome) {
        return storedOutcome;
      }

      const createdAt = clock.now().toISOString();
      const matchmakingRequest = createMatchmakingRequest({
        createdAt,
        playerId: playerIdentity,
        region: requestPreferences.region,
        requestId: randomUUID(),
        role: player.role,
        settings: requestPreferences.settings,
      });
      matchmakingRequestsById.set(
        matchmakingRequest.requestId,
        matchmakingRequest,
      );

      const selectedLobby = normalizedPreferences
        ? matchmakingService.findCompatibleLobby({
            preferences: normalizedPreferences,
          })
        : matchmakingService.findJoinableLobby();

      if (!selectedLobby) {
        const response = mapNoLobbyResponse();
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.NO_LOBBY,
          updatedAt: createdAt,
        });
        storeOutcome({
          createdAt,
          idempotencyKey,
          playerIdentity,
          preferencesFingerprint,
          response,
        });
        publishEvent(player, "public_lobby.no_lobby", {
          message: response.message,
          options: response.options,
        });
        return response;
      }

      synchronizePublicLobbyLifecycle({
        lobbyId: selectedLobby.lobbyId,
      });
      const selection = matchmakingService.confirmLobbySelection(
        selectedLobby.lobbyId,
      );
      if (selection.kind === "no_lobby") {
        const response = mapNoLobbyResponse();
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.NO_LOBBY,
          updatedAt: createdAt,
        });
        storeOutcome({
          createdAt,
          idempotencyKey,
          playerIdentity,
          preferencesFingerprint,
          response,
        });
        publishEvent(player, "public_lobby.no_lobby", {
          message: response.message,
          options: response.options,
        });
        return response;
      }

      if (selection.kind === "retrying") {
        const response = mapRetryingResponse(selection.retryAfterSeconds);
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.FAILED,
          updatedAt: createdAt,
        });
        storeOutcome({
          createdAt,
          idempotencyKey,
          playerIdentity,
          preferencesFingerprint,
          response,
        });
        publishEvent(player, "public_lobby.retrying", {
          message: response.message,
          retryAfterSeconds: response.retryAfterSeconds,
        });
        return response;
      }

      if (selection.kind === "late_join_denied") {
        const response = mapLateJoinDeniedResponse();
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.FAILED,
          updatedAt: createdAt,
        });
        storeOutcome({
          createdAt,
          idempotencyKey,
          playerIdentity,
          preferencesFingerprint,
          response,
        });
        return response;
      }

      const assignmentResult = assignPlayerToLobby({
        lobby: selection.lobby,
        player,
        requestId: matchmakingRequest.requestId,
      });

      if (!assignmentResult) {
        const response = mapNoLobbyResponse();
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.NO_LOBBY,
          updatedAt: createdAt,
        });
        storeOutcome({
          createdAt,
          idempotencyKey,
          playerIdentity,
          preferencesFingerprint,
          response,
        });
        return response;
      }

      const { assignment, participant } = assignmentResult;

      if (shouldFailRealtimeConnect()) {
        assignmentsById.set(assignment.assignmentId, {
          ...assignment,
          status: LOBBY_ASSIGNMENT_STATUS.FAILED,
        });
        cleanupFailedAssignment(assignment, participant.participantId);
        matchmakingRequestsById.set(matchmakingRequest.requestId, {
          ...matchmakingRequest,
          status: MATCHMAKING_REQUEST_STATUS.FAILED,
          updatedAt: clock.now().toISOString(),
        });
        publishEvent(player, "public_lobby.connection_failed", {
          assignmentId: assignment.assignmentId,
          lobbyId: assignment.lobbyId,
          reason: "realtime_connect_failed",
          retryable: true,
        });
        throw createPublicLobbyError(
          PUBLIC_LOBBY_ERROR_CODES.REALTIME_CONNECT_FAILED,
          {
            details: {
              assignmentId: assignment.assignmentId,
              lobbyId: assignment.lobbyId,
            },
          },
        );
      }

      const refreshedLobby = lobbyRepository.getLobby(assignment.lobbyId);
      const stateSnapshot = createLobbyStateSnapshot(refreshedLobby, {
        capturedAt: clock.now().toISOString(),
      });
      const response = {
        assignment: {
          assignmentId: assignment.assignmentId,
          connectToken: assignment.connectToken,
          idempotencyWindowSeconds,
          lobbyId: assignment.lobbyId,
          participantId: assignment.participantId,
          stateSnapshot,
        },
        result: JOIN_ATTEMPT_OUTCOMES.ASSIGNED,
      };

      matchmakingRequestsById.set(matchmakingRequest.requestId, {
        ...matchmakingRequest,
        status: MATCHMAKING_REQUEST_STATUS.ASSIGNED,
        updatedAt: clock.now().toISOString(),
      });
      storeOutcome({
        createdAt,
        idempotencyKey,
        playerIdentity,
        preferencesFingerprint,
        response,
      });
      publishEvent(player, "public_lobby.assigned", {
        assignmentId: assignment.assignmentId,
        lobbyId: assignment.lobbyId,
        participantId: assignment.participantId,
        stateSnapshot,
      });
      publishEvent(player, "public_lobby.state_sync", {
        lobbyId: assignment.lobbyId,
        participants: stateSnapshot.participants,
        readyStatus: stateSnapshot.readyStatus,
        settings: stateSnapshot.settings,
        stateVersion: stateSnapshot.stateVersion,
      });

      return response;
    },
  };
}
