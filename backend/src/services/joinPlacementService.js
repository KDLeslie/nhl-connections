/* Purpose: Execute UC-05 private and random placement with final capacity/late-join checks and state sync. */
import { ApiError } from "../api/error-handler.js";
import {
  JOIN_REJECTION_REASONS,
  createJoinFlowError,
} from "../api/errors/joinErrors.js";
import { JOIN_MATCH_TYPES } from "../models/JoinRequest.js";
import { createJoinLobby } from "../models/lobby.js";
import { createMatchSession } from "../models/MatchSession.js";
import { createPlayerSlot } from "../models/PlayerSlot.js";
import {
  createSessionStateSnapshot,
  isSnapshotStale,
} from "../models/SessionStateSnapshot.js";

function mapPrivateError(error) {
  if (!(error instanceof ApiError)) {
    return createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED);
  }

  if (
    ["INVALID_INVITE_CODE", "INVITE_NOT_FOUND", "INVITE_EXPIRED"].includes(
      error.errorCode,
    )
  ) {
    return createJoinFlowError(JOIN_REJECTION_REASONS.INVALID_CODE, {
      message: error.message,
    });
  }

  if (error.errorCode === "LOBBY_FULL") {
    return createJoinFlowError(JOIN_REJECTION_REASONS.LOBBY_FULL, {
      message: error.message,
    });
  }

  if (error.errorCode === "LATE_JOIN_DENIED") {
    return createJoinFlowError(JOIN_REJECTION_REASONS.LATE_JOIN_DISALLOWED, {
      message: error.message,
    });
  }

  return createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
    message: error.message,
  });
}

function mapRandomError(error) {
  if (!(error instanceof ApiError)) {
    return createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED);
  }

  if (error.errorCode === "DUPLICATE_REQUEST") {
    return createJoinFlowError(JOIN_REJECTION_REASONS.DUPLICATE_REQUEST, {
      message: error.message,
    });
  }

  if (error.errorCode === "LOBBY_FULL") {
    return createJoinFlowError(JOIN_REJECTION_REASONS.LOBBY_FULL, {
      message: error.message,
    });
  }

  return createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
    message: error.message,
  });
}

function listActivePrivateParticipants(lobby) {
  return (lobby.participants ?? []).filter(
    (participant) => !participant.removedAt,
  );
}

function mapPrivateMatchStatus(lobby) {
  if (lobby.matchStartedAt) {
    return "active";
  }

  if (lobby.status === "pending") {
    return "forming";
  }

  return "paused";
}

function mapPublicMatchStatus(lobby) {
  if (lobby.status === "in_progress") {
    return "active";
  }

  if (lobby.status === "closed") {
    return "paused";
  }

  return "forming";
}

/**
 * Create the join placement service.
 * @param {{
 *   clock?: { now: () => Date },
 *   joinEnv: ReturnType<import('../config/env.js').getJoinMatchEnv>,
 *   joinAttemptService: ReturnType<import('./joinAttemptService.js').createJoinAttemptService>,
 *   lobbyRepository: ReturnType<import('./lobbyRepository.js').createLobbyRepository>,
 *   matchRuntimeService?: { getMatch: (matchId: string) => null | { currentPlayerId?: string, turnId?: string } },
 *   privateLobbyJoinService: ReturnType<import('./privateLobbyJoinService.js').createPrivateLobbyJoinService>
 * }} options
 */
export function createJoinPlacementService({
  clock = { now: () => new Date() },
  joinEnv,
  joinAttemptService,
  lobbyRepository,
  matchRuntimeService = {
    getMatch() {
      return null;
    },
  },
  privateLobbyJoinService,
}) {
  function assertFreshSnapshot(snapshot) {
    if (
      !isSnapshotStale(snapshot, {
        now: clock.now(),
        staleAfterMilliseconds: joinEnv.stateSnapshotMaxStalenessMilliseconds,
      })
    ) {
      return;
    }

    throw createJoinFlowError(JOIN_REJECTION_REASONS.CONNECTION_FAILED, {
      message:
        "The synchronized state was stale. Retry to join with a fresh snapshot.",
    });
  }

  function buildPrivateSuccessResponse({ lobby, participantId, player }) {
    const activeParticipants = listActivePrivateParticipants(lobby);
    const matchStatus = mapPrivateMatchStatus(lobby);
    const runtimeMatch = matchRuntimeService.getMatch(lobby.lobbyId);
    const activeMatchSettings =
      matchStatus === "active" && runtimeMatch?.settingsSnapshot
        ? runtimeMatch.settingsSnapshot
        : lobby.settings;
    const serverTimestamp = clock.now().toISOString();
    const playerSlot = createPlayerSlot({
      assignedAt: serverTimestamp,
      matchId: lobby.lobbyId,
      participantId,
      slotId: participantId,
    });
    const sessionStateSnapshot = createSessionStateSnapshot({
      chainProgress: [],
      matchId: lobby.lobbyId,
      matchStatus,
      participantIds: activeParticipants.map(
        (participant) => participant.participantId,
      ),
      ruleset: {
        visibility: "private",
        ...structuredClone(activeMatchSettings ?? {}),
      },
      serverTimestamp,
      timerSettings: {
        turnTimerSeconds:
          Number(
            activeMatchSettings?.turnTimerSeconds ??
              runtimeMatch?.turnTimerSeconds,
          ) || null,
      },
    });
    assertFreshSnapshot(sessionStateSnapshot);
    const joinLobby = createJoinLobby({
      lobbyId: lobby.lobbyId,
      participantIds: sessionStateSnapshot.participantIds,
      settings: sessionStateSnapshot.ruleset,
      status: matchStatus,
    });
    const matchSession = createMatchSession({
      matchId: lobby.lobbyId,
      playerSlot,
      sessionStateSnapshot,
      status: matchStatus,
    });

    return {
      currentPlayerId: runtimeMatch?.currentPlayerId ?? null,
      lobby: joinLobby,
      matchSession,
      matchStatus,
      playerSlotId: participantId,
      realtimeEndpoint: joinEnv.realtimeEndpoint,
      sessionStateSnapshot,
      sessionType: player.sessionType,
      turnId: runtimeMatch?.turnId ?? "turn-1",
    };
  }

  function buildRandomSuccessResponse({ assignment, player }) {
    const lobby = lobbyRepository.getLobby(assignment.lobbyId);
    const matchStatus = mapPublicMatchStatus(lobby ?? { status: "open" });
    const rawSnapshot = assignment.stateSnapshot;
    const sessionStateSnapshot = createSessionStateSnapshot({
      chainProgress: [],
      matchId: assignment.lobbyId,
      matchStatus,
      participantIds: (rawSnapshot.participants ?? []).map(
        (participant) => participant.participantId,
      ),
      ruleset: {
        visibility: "public",
        ...structuredClone(rawSnapshot.settings ?? {}),
      },
      serverTimestamp: rawSnapshot.capturedAt ?? clock.now().toISOString(),
      timerSettings: {
        timerRules: rawSnapshot.settings?.timerRules ?? null,
      },
    });
    assertFreshSnapshot(sessionStateSnapshot);
    const playerSlot = createPlayerSlot({
      assignedAt: clock.now().toISOString(),
      matchId: assignment.lobbyId,
      participantId: assignment.participantId,
      slotId: assignment.participantId,
    });
    const matchSession = createMatchSession({
      matchId: assignment.lobbyId,
      playerSlot,
      sessionStateSnapshot,
      status: matchStatus,
    });

    return {
      lobby: createJoinLobby({
        lobbyId: assignment.lobbyId,
        participantIds: sessionStateSnapshot.participantIds,
        settings: sessionStateSnapshot.ruleset,
        status: matchStatus,
      }),
      matchSession,
      matchStatus,
      playerSlotId: assignment.participantId,
      realtimeEndpoint: joinEnv.realtimeEndpoint,
      sessionStateSnapshot,
      sessionType: player.sessionType,
    };
  }

  function placePrivate({ joinRequest, player }) {
    try {
      const result = privateLobbyJoinService.joinLobby({
        inviteCode: joinRequest.lobbyCode,
        player,
      });
      return buildPrivateSuccessResponse({
        lobby: result.lobby,
        participantId: result.participantId,
        player,
      });
    } catch (error) {
      throw mapPrivateError(error);
    }
  }

  function placeRandom({ joinRequest, player }) {
    try {
      const result = joinAttemptService.joinPublicLobby({
        idempotencyKey: joinRequest.clientSessionId ?? undefined,
        player,
        preferences: undefined,
      });

      const outcome = result.kind ?? result.result;

      if (outcome === "assigned") {
        return buildRandomSuccessResponse({
          assignment: result.assignment,
          player,
        });
      }

      if (outcome === "no_lobby") {
        throw createJoinFlowError(JOIN_REJECTION_REASONS.TIMEOUT, {
          message: `No suitable match found within ${joinEnv.randomMatchTimeoutSeconds} seconds.`,
          options: ["keep_searching", "change_parameters", "create_new_lobby"],
        });
      }

      if (outcome === "late_join_denied") {
        throw createJoinFlowError(JOIN_REJECTION_REASONS.LATE_JOIN_DISALLOWED, {
          message: result.message,
        });
      }

      throw createJoinFlowError(JOIN_REJECTION_REASONS.LOBBY_FULL, {
        message: result.message,
      });
    } catch (error) {
      if (error instanceof Error && error.name === "JoinFlowError") {
        throw error;
      }

      throw mapRandomError(error);
    }
  }

  return {
    /**
     * Place one player into the requested match type.
     * @param {{
     *   joinRequest: ReturnType<import('../models/JoinRequest.js').createJoinRequest>,
     *   player: {
     *     accountId?: string,
     *     displayName: string,
     *     guestSessionId?: string,
     *     role: string,
     *     sessionType: 'guest' | 'registered'
     *   }
     * }} options
     */
    placePlayer({ joinRequest, player }) {
      if (joinRequest.matchType === JOIN_MATCH_TYPES.PRIVATE) {
        return placePrivate({
          joinRequest,
          player,
        });
      }

      return placeRandom({
        joinRequest,
        player,
      });
    },
  };
}
