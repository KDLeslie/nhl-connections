/* c8 ignore start */
/* Purpose: Expose presentation-ready turn state and fuzzy player suggestions for active-match clients. */
import { ApiError } from '../../api/error-handler.js';
import { createParticipantPresence } from '../../models/participantPresence.js';
import { createResyncStatus, RESYNC_STATE } from '../../models/resyncStatus.js';
import { createTurnState } from '../../models/turnState.js';
import { resolveRegisteredPlayerDisplayName } from '../registeredPlayerDisplayName.js';
import { createPlayerSearchService } from './playerSearchService.js';

const ACCOUNT_PLAYER_ID_PREFIX = 'account:';

function clampLimit(rawLimit, fallback = 8, max = 20) {
  const parsed = Number(rawLimit);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function toPlayerDisplayName(player, fallbackId) {
  if (typeof player?.displayName === 'string' && player.displayName.trim().length > 0) {
    return player.displayName.trim();
  }

  return fallbackId;
}

function normalizeOptionalString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function toParticipantLabel(participant, playerAccountModel) {
  if (typeof participant?.playerLabel === 'string' && participant.playerLabel.trim().length > 0) {
    return participant.playerLabel.trim();
  }

  const displayName = normalizeOptionalString(participant?.displayName);
  const playerId = normalizeOptionalString(participant?.playerId);
  const accountIdFromPlayerId =
    playerId && playerId.startsWith(ACCOUNT_PLAYER_ID_PREFIX)
      ? normalizeOptionalString(playerId.slice(ACCOUNT_PLAYER_ID_PREFIX.length))
      : null;
  const resolvedUsername =
    accountIdFromPlayerId
      ? resolveRegisteredPlayerDisplayName({
          accountId: accountIdFromPlayerId,
          fallback: null,
          playerAccountModel
        })
      : null;

  // If the lobby stored an internal account id as the display name, prefer the public username.
  if (
    typeof resolvedUsername === 'string' &&
    resolvedUsername.trim().length > 0 &&
    accountIdFromPlayerId &&
    resolvedUsername !== accountIdFromPlayerId &&
    (!displayName || displayName === accountIdFromPlayerId)
  ) {
    return resolvedUsername.trim();
  }

  if (displayName) {
    return displayName;
  }

  if (
    typeof participant?.participantId === 'string' &&
    participant.participantId.trim().length > 0
  ) {
    return 'Guest player';
  }

  if (accountIdFromPlayerId) {
    return resolveRegisteredPlayerDisplayName({
      accountId: accountIdFromPlayerId,
      fallback: 'Registered player',
      playerAccountModel
    });
  }

  return 'Unknown player';
}


/**
 * Create read models for active turn state and fuzzy-search player suggestions.
 * @param {{
 *   lobbyRepository?: { getLobby: (lobbyId: string) => Record<string, unknown> | null },
 *   matchRuntimeService: ReturnType<import('./matchRuntimeService.js').createMatchRuntimeService>,
 *   playerAccountModel?: { findById: (accountId: string) => { username?: string | null } | null },
 *   playerRelationshipRepository: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>
 * }} options
 */
export function createMatchTurnStateService({
  clock = {
    now: () => new Date()
  },
  lobbyRepository = {
    getLobby() {
      return null;
    }
  },
  matchRuntimeService,
  playerAccountModel = {
    findById() {
      return null;
    }
  },
  playerRelationshipRepository,
  turnStateEventsPublisher = {
    publishDesync() {
      return null;
    },
    publishResyncFailed() {
      return null;
    }
  },
  turnTimerService = {
    ensureTurnTimer({ matchId, turnId }) {
      const serverTimestamp = clock.now().toISOString();
      return {
        expiresAt: serverTimestamp,
        matchId,
        remainingMs: 0,
        serverTimestamp,
        startedAt: serverTimestamp,
        turnId
      };
    }
  }
}) {
  const snapshotAvailabilityByMatchId = new Map();
  const resyncStatusByScope = new Map();
  const playerSearchService = createPlayerSearchService({
    playerRelationshipRepository
  });

  function toResyncScope(matchId, participantId) {
    return `${matchId}::${participantId}`;
  }

  function readResyncStatus(matchId, participantId) {
    return (
      resyncStatusByScope.get(toResyncScope(matchId, participantId)) ??
      createResyncStatus({
        lastSnapshotAt: null,
        resyncRequestedAt: null,
        resyncState: RESYNC_STATE.IDLE
      })
    );
  }

  function writeResyncStatus(matchId, participantId, status) {
    const normalized = createResyncStatus(status);
    resyncStatusByScope.set(toResyncScope(matchId, participantId), normalized);
    return normalized;
  }

  function resolveStatusMessage(match) {
    const activeParticipant = match.participants.find(
      (participant) => participant.participantId === match.activeTurnParticipantId
    );
    if (match.status === 'paused' || activeParticipant?.isConnected === false) {
      return 'Waiting for the active player to reconnect.';
    }

    return null;
  }

  function assertAuthorizedMatch({ actor, matchId, participantId }) {
    matchRuntimeService.authorizeParticipantActor({
      actor,
      matchId,
      participantId
    });

    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw new ApiError({
        errorCode: 'match_not_found',
        message: `No active match exists for ${matchId}.`,
        status: 404
      });
    }

    return match;
  }

  function assertMatch(matchId) {
    const match = matchRuntimeService.getMatch(matchId);
    if (!match) {
      throw new ApiError({
        errorCode: 'match_not_found',
        message: `No active match exists for ${matchId}.`,
        status: 404
      });
    }

    return match;
  }

  function findCanonicalPlayer(canonicalPlayerId) {
    if (typeof canonicalPlayerId !== 'string' || canonicalPlayerId.trim().length === 0) {
      return null;
    }

    return playerRelationshipRepository.findCanonicalPlayer(canonicalPlayerId.trim());
  }

  function resolvePlayerSummary(canonicalPlayerId) {
    if (typeof canonicalPlayerId !== 'string' || canonicalPlayerId.trim().length === 0) {
      return null;
    }

    const normalizedPlayerId = canonicalPlayerId.trim();
    const player = findCanonicalPlayer(normalizedPlayerId);

    return {
      canonicalPlayerId: normalizedPlayerId,
      displayName: toPlayerDisplayName(player, normalizedPlayerId)
    };
  }

  function resolveParticipantLabels(matchId) {
    const lobby = lobbyRepository.getLobby(matchId);
    const participantLabels = new Map();

    for (const participant of lobby?.participants ?? []) {
      if (
        typeof participant?.participantId === 'string' &&
        participant.participantId.trim().length > 0
      ) {
        participantLabels.set(
          participant.participantId,
          toParticipantLabel(participant, playerAccountModel)
        );
      }
    }

    return participantLabels;
  }

  function buildTurnState(
    match,
    {
      matchId,
      participantId = null,
      recentLimit = 5,
      viewerRole = 'participant'
    }
  ) {
    const participantLabels = resolveParticipantLabels(matchId);
    const startingPlayerId = match.chainPlayerIds[0] ?? match.currentPlayerId ?? null;
    const acceptedPlayers = match.chainPlayerIds.slice(1);
    const normalizedRecentLimit = clampLimit(recentLimit, 5, 10);
    const currentPlayer = resolvePlayerSummary(match.currentPlayerId);
    const timerState = turnTimerService.ensureTurnTimer({
      matchId,
      turnId: match.turnId
    });
    const participantPresence = match.participants.map((matchParticipant) =>
      createParticipantPresence({
        connectionStatus: matchParticipant.isConnected === false ? 'disconnected' : 'connected',
        participantId: matchParticipant.participantId,
        role: matchParticipant.role ?? 'registered_user'
      })
    );
    const nextResyncStatus =
      typeof participantId === 'string'
        ? writeResyncStatus(matchId, participantId, {
            ...readResyncStatus(matchId, participantId),
            lastSnapshotAt: timerState.serverTimestamp
          })
        : createResyncStatus({
            errorMessage: null,
            lastSnapshotAt: timerState.serverTimestamp,
            resyncRequestedAt: null,
            resyncState: RESYNC_STATE.IDLE
          });
    const statusMessage = resolveStatusMessage(match);
    const activePlayerName = currentPlayer?.displayName ?? 'Unknown player';
    const configuredTurnDurationSeconds =
      Number.isInteger(match.turnTimerSeconds) && match.turnTimerSeconds > 0
        ? match.turnTimerSeconds
        : undefined;
    const isSpectatorViewer =
      viewerRole === 'spectator' ||
      (typeof participantId === 'string' &&
        match.participants.find((candidate) => candidate.participantId === participantId)?.role ===
          'spectator');

    return {
      ...createTurnState({
        activePlayerAvatar: null,
        activePlayerId: match.currentPlayerId,
        activePlayerName,
        expiresAt: timerState.expiresAt,
        matchId,
        remainingMs: timerState.remainingMs,
        serverTimestamp: timerState.serverTimestamp,
        turnDurationSeconds: configuredTurnDurationSeconds,
        turnId: match.turnId
      }),
      currentParticipantId: match.activeTurnParticipantId,
      currentParticipantLabel:
        participantLabels.get(match.activeTurnParticipantId) ?? 'Unknown player',
      currentPlayer,
      errorMessage: nextResyncStatus.errorMessage,
      isCurrentUsersTurn:
        typeof participantId === 'string' && match.activeTurnParticipantId === participantId,
      isPaused: match.status === 'paused',
      isSpectator: isSpectatorViewer,
      lastSnapshotAt: nextResyncStatus.lastSnapshotAt,
      participants: match.participants.map((matchParticipant) => ({
        connectionStatus: matchParticipant.isConnected === false ? 'disconnected' : 'connected',
        isCurrentTurn: matchParticipant.participantId === match.activeTurnParticipantId,
        participantId: matchParticipant.participantId,
        playerLabel:
          participantLabels.get(matchParticipant.participantId) ?? 'Unknown player',
        role: matchParticipant.role ?? 'registered_user'
      })),
      participantPresence,
      recentPlayers: acceptedPlayers
        .slice(-normalizedRecentLimit)
        .reverse()
        .map((canonicalPlayerId, index) => ({
          ...resolvePlayerSummary(canonicalPlayerId),
          relativeOrder: acceptedPlayers.length - index
        })),
      resyncRequestedAt: nextResyncStatus.resyncRequestedAt,
      resyncState: nextResyncStatus.resyncState,
      startingPlayer: resolvePlayerSummary(startingPlayerId),
      statusMessage,
      turnId: match.turnId
    };
  }

  return {
    getTurnState({ actor, matchId, participantId, recentLimit = 5 }) {
      if (snapshotAvailabilityByMatchId.get(matchId) === false) {
        throw new ApiError({
          details: {
            status: 'unavailable'
          },
          errorCode: 'turn_state_snapshot_unavailable',
          message: 'Turn state snapshot is temporarily unavailable.',
          status: 503
        });
      }

      const match = assertAuthorizedMatch({
        actor,
        matchId,
        participantId
      });
      return buildTurnState(match, {
        matchId,
        participantId,
        recentLimit
      });
    },
    getSpectatorTurnState({ matchId, recentLimit = 5 }) {
      const match = assertMatch(matchId);
      return buildTurnState(match, {
        matchId,
        participantId: null,
        recentLimit,
        viewerRole: 'spectator'
      });
    },
    clearResyncStatus({ matchId, participantId }) {
      return writeResyncStatus(matchId, participantId, {
        errorMessage: null,
        lastSnapshotAt: clock.now().toISOString(),
        resyncRequestedAt: null,
        resyncState: RESYNC_STATE.IDLE
      });
    },
    listResyncStatus() {
      return [...resyncStatusByScope.entries()].map(([scope, status]) => ({
        scope,
        ...status
      }));
    },
    markResyncFailed({ errorMessage, matchId, participantId, serverTimestamp = clock.now().toISOString() }) {
      const status = writeResyncStatus(matchId, participantId, {
        errorMessage: errorMessage ?? 'Unable to refresh turn state.',
        lastSnapshotAt: null,
        resyncRequestedAt: serverTimestamp,
        resyncState: RESYNC_STATE.FAILED
      });
      turnStateEventsPublisher.publishResyncFailed({
        errorMessage: status.errorMessage ?? 'Unable to refresh turn state.',
        matchId,
        participantId,
        serverTimestamp
      });
      return status;
    },
    markResyncing({ matchId, participantId, resyncRequestedAt = clock.now().toISOString() }) {
      const status = writeResyncStatus(matchId, participantId, {
        errorMessage: null,
        lastSnapshotAt: null,
        resyncRequestedAt,
        resyncState: RESYNC_STATE.RESYNCING
      });
      turnStateEventsPublisher.publishDesync({
        matchId,
        participantId,
        resyncRequestedAt
      });
      return status;
    },
    searchPlayers({ actor, limit = 8, matchId, participantId, query }) {
      const match = assertAuthorizedMatch({
        actor,
        matchId,
        participantId
      });
      return playerSearchService.searchPlayers({
        currentPlayerId: match.currentPlayerId,
        limit,
        query,
        usedPlayerIds: match.chainPlayerIds
      });
    },
    setSnapshotAvailability({ isAvailable, matchId }) {
      snapshotAvailabilityByMatchId.set(matchId, Boolean(isAvailable));
      return snapshotAvailabilityByMatchId.get(matchId);
    }
  };
}
/* c8 ignore stop */
