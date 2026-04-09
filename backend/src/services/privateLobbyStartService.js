/* Purpose: Start private-lobby matches and seed authoritative runtime turn state. */
import { randomInt } from 'node:crypto';
import { LOBBY_ERROR_CODES, LOBBY_STATUS } from '../types/lobby.js';
import { SETUP_WINDOW_STATE } from '../models/matchSetup/upcomingMatchSetupSession.js';

const DEFAULT_STARTING_PLAYER_ID = '8478402';
const DEFAULT_STARTING_TURN_ID = 'turn-1';
const GUEST_PLAYER_ID_PREFIX = 'guest:';

function listActiveParticipants(lobby) {
  return lobby.participants.filter((participant) => !participant.removedAt);
}

function toPrematchParticipantRole(participant) {
  return participant.accountId ? 'registered_user' : 'guest_user';
}

function toPrematchParticipantIdentity(participant) {
  if (typeof participant.playerId === 'string' && participant.playerId.trim().length > 0) {
    return participant.playerId;
  }

  if (participant.accountId) {
    return `account:${participant.accountId}`;
  }

  return null;
}

function toMatchParticipant(participant) {
  const selectedPowerupIds = Array.isArray(participant.selectedPowerupIds)
    ? participant.selectedPowerupIds
        .filter((value) => typeof value === 'string' && value.trim().length > 0)
        .map((value) => value.trim())
    : [];

  const participantNameFields = {
    ...(typeof participant.displayName === 'string' && participant.displayName.trim().length > 0
      ? { displayName: participant.displayName.trim() }
      : {}),
    ...(typeof participant.playerLabel === 'string' && participant.playerLabel.trim().length > 0
      ? { playerLabel: participant.playerLabel.trim() }
      : {})
  };

  if (participant.accountId) {
    return {
      accountId: participant.accountId,
      participantId: participant.participantId,
      role: 'registered_user',
      selectedPowerupIds,
      ...participantNameFields
    };
  }

  if (typeof participant.playerId === 'string' && participant.playerId.startsWith(GUEST_PLAYER_ID_PREFIX)) {
    return {
      guestSessionId: participant.playerId.slice(GUEST_PLAYER_ID_PREFIX.length),
      participantId: participant.participantId,
      role: 'guest_user',
      selectedPowerupIds,
      ...participantNameFields
    };
  }

  return {
    participantId: participant.participantId,
    role: 'guest_user',
    selectedPowerupIds,
    ...participantNameFields
  };
}

function isEligibleDemoAccount({ demoPlayerSelection, sessionAccountId }) {
  if (
    !demoPlayerSelection ||
    demoPlayerSelection.enabled !== true ||
    typeof sessionAccountId !== 'string' ||
    sessionAccountId.trim().length === 0
  ) {
    return false;
  }

  const normalizedAccountId = sessionAccountId.trim();
  if (typeof demoPlayerSelection.isEligibleAccountId === 'function') {
    return demoPlayerSelection.isEligibleAccountId(normalizedAccountId);
  }

  const eligibleAccountIds = demoPlayerSelection.eligibleAccountIds;
  if (eligibleAccountIds instanceof Set) {
    return eligibleAccountIds.has(normalizedAccountId);
  }

  if (Array.isArray(eligibleAccountIds)) {
    return eligibleAccountIds.includes(normalizedAccountId);
  }

  return false;
}

function resolveStartingPlayerId({
  forcedStartingPlayerId,
  playerRelationshipRepository,
  randomIntImplementation
}) {
  if (typeof forcedStartingPlayerId === 'string' && forcedStartingPlayerId.trim().length > 0) {
    return forcedStartingPlayerId.trim();
  }

  if (typeof playerRelationshipRepository?.getRandomCanonicalPlayerId === 'function') {
    const randomCanonicalPlayerId = playerRelationshipRepository.getRandomCanonicalPlayerId({
      randomIntImplementation
    });
    if (typeof randomCanonicalPlayerId === 'string' && randomCanonicalPlayerId.trim().length > 0) {
      return randomCanonicalPlayerId.trim();
    }
  }

  if (typeof playerRelationshipRepository?.listRelationships === 'function') {
    const candidatePlayerIds = playerRelationshipRepository
      .listRelationships()
      .flatMap((relationship) => [relationship?.playerAId, relationship?.playerBId])
      .filter((playerId) => typeof playerId === 'string' && playerId.trim().length > 0)
      .map((playerId) => playerId.trim());

    if (candidatePlayerIds.length === 1) {
      return candidatePlayerIds[0];
    }

    if (candidatePlayerIds.length > 1) {
      const nextRandomIndex =
        typeof randomIntImplementation === 'function'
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
 * Create the private-lobby start-match orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   errorCatalog: ReturnType<import('./lobbyErrorCatalog.js').createLobbyErrorCatalog>,
 *   lobbyConnectionService: ReturnType<import('./lobbyConnectionService.js').createLobbyConnectionService>,
 *   lobbyEventsPublisher: ReturnType<import('./realtime/lobbyEvents.js').createLobbyEventsPublisher>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchPowerupActivationService?: ReturnType<import('./matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService> | null,
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   realtimeMatchService?: ReturnType<import('./realtime/realtimeMatchService.js').createRealtimeMatchService> | null,
 *   prematchPowerupLoadoutService?: ReturnType<import('./matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService> | null,
 *   playerRelationshipRepository?: { listRelationships: () => Array<{ playerAId?: string, playerBId?: string }> },
 *   demoPlayerSelection?: {
 *     enabled: boolean,
 *     eligibleAccountIds?: Set<string> | string[],
 *     isEligibleAccountId?: (accountId: string) => boolean,
 *     multiplayerStartPlayerId?: string
 *   },
 *   timerService?: { clearTimersForMatch: (options: { matchId: string }) => number },
 *   timeoutResolutionService?: { clearForMatch: (options: { matchId: string }) => number },
 *   usedPlayerReservationStore?: { clearMatchReservations: (options: { matchId: string }) => number },
 *   randomIntImplementation?: (maxExclusive: number) => number
 * }} options
 */
export function createPrivateLobbyStartService({
  clock,
  errorCatalog,
  lobbyConnectionService,
  lobbyEventsPublisher,
  lobbyRepository,
  matchPowerupActivationService = null,
  matchRuntimeService,
  realtimeMatchService = null,
  prematchPowerupLoadoutService = null,
  playerRelationshipRepository,
  demoPlayerSelection = null,
  timerService = {
    clearTimersForMatch() {
      return 0;
    }
  },
  timeoutResolutionService = {
    clearForMatch() {
      return 0;
    }
  },
  usedPlayerReservationStore = {
    clearMatchReservations() {
      return 0;
    }
  },
  randomIntImplementation = randomInt
}) {
  function getLobbyOrThrow(lobbyId) {
    const lobby = lobbyRepository.getLobby(lobbyId);
    if (!lobby || lobby.visibility !== 'private') {
      throw errorCatalog.create(LOBBY_ERROR_CODES.LOBBY_NOT_FOUND);
    }

    return lobby;
  }

  function ensureRealtimeMatchRuntime({
    matchId,
    participants,
    turnOwnerParticipantId,
    turnTimerSeconds = 30
  }) {
    if (
      !realtimeMatchService ||
      typeof realtimeMatchService.getMatch !== 'function' ||
      typeof realtimeMatchService.createMatch !== 'function'
    ) {
      return;
    }

    let hasMatch = false;
    try {
      const realtimeMatch = realtimeMatchService.getMatch(matchId);
      hasMatch = Boolean(realtimeMatch);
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
      timerRemainingMs: Math.max(0, Math.round(turnTimerSeconds * 1000))
    });
  }

  function ensureMatchRuntime(lobby, { forceReset = false, sessionAccountId = null } = {}) {
    const existingMatch = matchRuntimeService.getMatch(lobby.lobbyId);
    if (existingMatch && !forceReset && existingMatch.status !== 'completed') {
      const realtimeParticipants = existingMatch.participants ?? listActiveParticipants(lobby).map(toMatchParticipant);
      ensureRealtimeMatchRuntime({
        matchId: lobby.lobbyId,
        participants: realtimeParticipants,
        turnOwnerParticipantId:
          existingMatch.activeTurnParticipantId ??
          realtimeParticipants[0]?.participantId ??
          lobby.hostParticipantId,
        turnTimerSeconds: existingMatch.turnTimerSeconds ?? 30
      });
      return existingMatch;
    }

    if (forceReset || existingMatch?.status === 'completed') {
      timerService.clearTimersForMatch({
        matchId: lobby.lobbyId
      });
      timeoutResolutionService.clearForMatch({
        matchId: lobby.lobbyId
      });
      usedPlayerReservationStore.clearMatchReservations({
        matchId: lobby.lobbyId
      });
      matchPowerupActivationService?.clearMatch?.({
        matchId: lobby.lobbyId
      });
    }

    const activeParticipants = listActiveParticipants(lobby).map(toMatchParticipant);
    const settingsSnapshot = {
      maxPlayers: Number(lobby.settings?.maxPlayers) || activeParticipants.length,
      powerupSlotsPerPlayer: Number(lobby.settings?.powerupSlotsPerPlayer) || 0,
      turnTimerSeconds: Number(lobby.settings?.turnTimerSeconds) || 30
    };

    const demoStartingPlayerId =
      isEligibleDemoAccount({ demoPlayerSelection, sessionAccountId }) &&
      typeof demoPlayerSelection?.multiplayerStartPlayerId === 'string' &&
      demoPlayerSelection.multiplayerStartPlayerId.trim().length > 0
        ? demoPlayerSelection.multiplayerStartPlayerId.trim()
        : null;

    const match = matchRuntimeService.createMatch({
      activeTurnParticipantId: lobby.hostParticipantId,
      currentPlayerId: resolveStartingPlayerId({
        forcedStartingPlayerId: demoStartingPlayerId,
        playerRelationshipRepository,
        randomIntImplementation
      }),
      matchId: lobby.lobbyId,
      matchMode: 'private_lobby',
      participants: activeParticipants,
      settingsSnapshot,
      turnTimerSeconds: settingsSnapshot.turnTimerSeconds,
      turnId: DEFAULT_STARTING_TURN_ID,
      turnSequence: 1
    });

    ensureRealtimeMatchRuntime({
      matchId: lobby.lobbyId,
      participants: activeParticipants,
      turnOwnerParticipantId: lobby.hostParticipantId,
      turnTimerSeconds: settingsSnapshot.turnTimerSeconds
    });

    return match;
  }

  function finalizePrematchForLobby(lobby) {
    if (
      !prematchPowerupLoadoutService ||
      typeof prematchPowerupLoadoutService.ensureSetupSession !== 'function' ||
      typeof prematchPowerupLoadoutService.setSetupWindowState !== 'function' ||
      typeof prematchPowerupLoadoutService.recordMatchStartLoadoutAssignment !== 'function'
    ) {
      return;
    }

    for (const participant of listActiveParticipants(lobby)) {
      const participantIdentity = toPrematchParticipantIdentity(participant);
      if (!participantIdentity) {
        continue;
      }

      prematchPowerupLoadoutService.ensureSetupSession({
        matchId: lobby.lobbyId,
        participantId: participantIdentity,
        participantRole: toPrematchParticipantRole(participant)
      });
      prematchPowerupLoadoutService.setSetupWindowState({
        matchId: lobby.lobbyId,
        participantId: participantIdentity,
        setupWindowState: SETUP_WINDOW_STATE.LOCKED
      });
      prematchPowerupLoadoutService.recordMatchStartLoadoutAssignment({
        matchId: lobby.lobbyId,
        participantId: participantIdentity
      });
    }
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
        ensureMatchRuntime(lobby, {
          sessionAccountId
        });
        return lobby;
      }

      const startedAt = clock.now().toISOString();
      const startedLobby = lobbyRepository.updateLobby(lobbyId, (currentLobby) => ({
        ...currentLobby,
        matchStartedAt: startedAt,
        status: LOBBY_STATUS.ACTIVE
      }));

      const runtimeLobby = startedLobby ?? {
        ...lobby,
        matchStartedAt: startedAt,
        status: LOBBY_STATUS.ACTIVE
      };

      ensureMatchRuntime(runtimeLobby, {
        forceReset: true,
        sessionAccountId
      });
      finalizePrematchForLobby(runtimeLobby);
      lobbyEventsPublisher.publish({
        eventType: 'lobby.match_started',
        lobbyId,
        payload: {
          lobbyId,
          startedAt
        }
      });

      return runtimeLobby;
    }
  };
}
