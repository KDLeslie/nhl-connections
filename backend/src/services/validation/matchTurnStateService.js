/* c8 ignore start */
/* Purpose: Expose presentation-ready turn state and fuzzy player suggestions for active-match clients. */
import { ApiError } from '../../api/error-handler.js';
import { createParticipantPresence } from '../../models/participantPresence.js';
import { createResyncStatus, RESYNC_STATE } from '../../models/resyncStatus.js';
import { VALIDATION_READ_MODES } from '../../models/relationship-update-batch.js';
import { createTurnState } from '../../models/turnState.js';

const MIN_SEARCH_QUERY_LENGTH = 3;
const SUBSTRING_MATCH_MIN_QUERY_LENGTH = 4;
const COMPACT_EDIT_DISTANCE_MIN_QUERY_LENGTH = 6;
const FUZZY_TOKEN_MATCH_MIN_QUERY_LENGTH = 4;

function clampLimit(rawLimit, fallback = 8, max = 20) {
  const parsed = Number(rawLimit);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/['’`-]/gu, ' ')
    .replace(/[^a-z0-9 ]/giu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
}

function compactSearchText(value) {
  return value.replace(/\s+/gu, '');
}

function createCandidateSearchIndex() {
  const entriesByCanonicalPlayerId = new Map();

  function createEntry(candidate) {
    const sourceText =
      typeof candidate?.normalizedName === 'string' && candidate.normalizedName.trim().length > 0
        ? candidate.normalizedName.trim()
        : String(candidate?.displayName ?? candidate?.canonicalPlayerId ?? '');
    const normalizedCandidate = normalizeSearchText(sourceText);

    return {
      candidateTokens: normalizedCandidate.split(' ').filter(Boolean),
      compactCandidate: compactSearchText(normalizedCandidate),
      normalizedCandidate,
      sourceText
    };
  }

  return {
    clear() {
      entriesByCanonicalPlayerId.clear();
    },
    get(candidate) {
      const candidateId = candidate?.canonicalPlayerId;
      if (typeof candidateId !== 'string' || candidateId.trim().length === 0) {
        return createEntry(candidate);
      }

      const key = candidateId.trim();
      const nextSourceText =
        typeof candidate?.normalizedName === 'string' && candidate.normalizedName.trim().length > 0
          ? candidate.normalizedName.trim()
          : String(candidate?.displayName ?? candidateId);
      const cached = entriesByCanonicalPlayerId.get(key);
      if (cached?.sourceText === nextSourceText) {
        return cached;
      }

      const nextEntry = createEntry(candidate);
      entriesByCanonicalPlayerId.set(key, nextEntry);
      return nextEntry;
    }
  };
}

function toPlayerDisplayName(player, fallbackId) {
  if (typeof player?.displayName === 'string' && player.displayName.trim().length > 0) {
    return player.displayName.trim();
  }

  return fallbackId;
}

function toParticipantLabel(participant) {
  if (typeof participant?.playerLabel === 'string' && participant.playerLabel.trim().length > 0) {
    return participant.playerLabel.trim();
  }

  if (typeof participant?.displayName === 'string' && participant.displayName.trim().length > 0) {
    return participant.displayName.trim();
  }

  if (
    typeof participant?.participantId === 'string' &&
    participant.participantId.trim().length > 0
  ) {
    return participant.participantId.trim();
  }

  return 'Unknown player';
}

function scoreTokenPrefixMatch(candidateTokens, queryTokens) {
  if (queryTokens.length === 0) {
    return false;
  }

  return queryTokens.every((queryToken) =>
    candidateTokens.some((candidateToken) => candidateToken.startsWith(queryToken))
  );
}

function scoreTokenSubstringMatch(normalizedCandidate, queryTokens) {
  if (queryTokens.length === 0) {
    return false;
  }

  return queryTokens.every((queryToken) => normalizedCandidate.includes(queryToken));
}

function resolveTokenEditDistanceThreshold(queryTokenLength) {
  if (queryTokenLength <= 4) {
    return 1;
  }

  return 2;
}

function calculateEditDistance(left, right, maxDistance = 2) {
  if (left === right) {
    return 0;
  }

  if (Math.abs(left.length - right.length) > maxDistance) {
    return maxDistance + 1;
  }

  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  const current = new Array(right.length + 1).fill(0);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    current[0] = leftIndex;
    let rowMinimum = current[0];

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        previous[rightIndex] + 1,
        current[rightIndex - 1] + 1,
        previous[rightIndex - 1] + substitutionCost
      );
      rowMinimum = Math.min(rowMinimum, current[rightIndex]);
    }

    if (rowMinimum > maxDistance) {
      return maxDistance + 1;
    }

    for (let index = 0; index <= right.length; index += 1) {
      previous[index] = current[index];
    }
  }

  return previous[right.length];
}

function scoreFuzzyTokenMatch(candidateTokens, queryTokens) {
  if (queryTokens.length === 0 || candidateTokens.length === 0) {
    return null;
  }

  const requireDistinctMatches = candidateTokens.length >= queryTokens.length;
  const usedCandidateTokenIndexes = new Set();
  let totalDistance = 0;

  for (const queryToken of queryTokens) {
    const maxDistance = resolveTokenEditDistanceThreshold(queryToken.length);
    let bestDistance = maxDistance + 1;
    let bestTokenIndex = -1;

    for (const [candidateIndex, candidateToken] of candidateTokens.entries()) {
      if (requireDistinctMatches && usedCandidateTokenIndexes.has(candidateIndex)) {
        continue;
      }

      if (Math.abs(candidateToken.length - queryToken.length) > maxDistance) {
        continue;
      }

      const distance = calculateEditDistance(candidateToken, queryToken, maxDistance);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestTokenIndex = candidateIndex;
      }
    }

    if (bestDistance > maxDistance || bestTokenIndex < 0) {
      return null;
    }

    if (requireDistinctMatches) {
      usedCandidateTokenIndexes.add(bestTokenIndex);
    }
    totalDistance += bestDistance;
  }

  return totalDistance;
}

function scoreCompactFuzzyMatch(compactCandidate, compactQuery) {
  if (compactQuery.length < COMPACT_EDIT_DISTANCE_MIN_QUERY_LENGTH) {
    return null;
  }

  const maxDistance = compactQuery.length <= 8 ? 2 : 3;
  if (Math.abs(compactCandidate.length - compactQuery.length) > maxDistance) {
    return null;
  }

  const distance = calculateEditDistance(compactCandidate, compactQuery, maxDistance);
  if (distance > maxDistance) {
    return null;
  }

  return distance;
}

function compareScoredCandidates(left, right) {
  if (left.score.value !== right.score.value) {
    return left.score.value - right.score.value;
  }

  if (left.score.fuzzyDistance !== right.score.fuzzyDistance) {
    return left.score.fuzzyDistance - right.score.fuzzyDistance;
  }

  if (left.score.teammateBoost !== right.score.teammateBoost) {
    return left.score.teammateBoost - right.score.teammateBoost;
  }

  return left.displayName.localeCompare(right.displayName);
}

function insertTopCandidate(candidates, nextCandidate, limit) {
  if (limit <= 0) {
    return;
  }

  const insertAt = candidates.findIndex(
    (existingCandidate) => compareScoredCandidates(nextCandidate, existingCandidate) < 0
  );
  if (insertAt < 0) {
    if (candidates.length < limit) {
      candidates.push(nextCandidate);
    }
    return;
  }

  candidates.splice(insertAt, 0, nextCandidate);
  if (candidates.length > limit) {
    candidates.pop();
  }
}

/**
 * Create read models for active turn state and fuzzy-search player suggestions.
 * @param {{
 *   lobbyRepository?: { getLobby: (lobbyId: string) => Record<string, unknown> | null },
 *   matchRuntimeService: ReturnType<import('./matchRuntimeService.js').createMatchRuntimeService>,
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
  const candidateSearchIndex = createCandidateSearchIndex();
  const searchCacheState = {
    canonicalPlayers: [],
    canonicalPlayersRevision: null,
    teammateIdsByPlayerId: new Map(),
    teammateRevision: null
  };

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
        participantLabels.set(participant.participantId, toParticipantLabel(participant));
      }
    }

    return participantLabels;
  }

  function readSearchRevisions() {
    if (typeof playerRelationshipRepository.getSearchRevisions !== 'function') {
      return null;
    }

    const revisions = playerRelationshipRepository.getSearchRevisions();
    if (!revisions || typeof revisions !== 'object') {
      return null;
    }

    return revisions;
  }

  function readCanonicalPlayersForSearch() {
    const revisions = readSearchRevisions();
    const revision =
      revisions && Number.isInteger(revisions.canonicalPlayersRevision)
        ? revisions.canonicalPlayersRevision
        : null;

    if (revision === null) {
      return playerRelationshipRepository.listCanonicalPlayers();
    }

    if (searchCacheState.canonicalPlayersRevision !== revision) {
      searchCacheState.canonicalPlayers = playerRelationshipRepository.listCanonicalPlayers();
      searchCacheState.canonicalPlayersRevision = revision;
      candidateSearchIndex.clear();
    }

    return searchCacheState.canonicalPlayers;
  }

  function resolveCurrentPlayerTeammateIds(currentPlayerId) {
    if (typeof currentPlayerId !== 'string' || currentPlayerId.trim().length === 0) {
      return new Set();
    }

    const normalizedCurrentPlayerId = currentPlayerId.trim();
    const revisions = readSearchRevisions();
    const relationshipsRevision =
      revisions && Number.isInteger(revisions.relationshipsRevision)
        ? revisions.relationshipsRevision
        : null;
    const canUseTeammateCache = relationshipsRevision !== null;

    if (
      canUseTeammateCache &&
      searchCacheState.teammateRevision !== relationshipsRevision
    ) {
      searchCacheState.teammateIdsByPlayerId.clear();
      searchCacheState.teammateRevision = relationshipsRevision;
    }

    if (
      canUseTeammateCache &&
      searchCacheState.teammateIdsByPlayerId.has(normalizedCurrentPlayerId)
    ) {
      return searchCacheState.teammateIdsByPlayerId.get(normalizedCurrentPlayerId);
    }

    if (typeof playerRelationshipRepository.listTeammateIdsForPlayer === 'function') {
      const teammateIds = new Set(
        playerRelationshipRepository.listTeammateIdsForPlayer({
          playerId: normalizedCurrentPlayerId,
          readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
        })
      );
      if (canUseTeammateCache) {
        searchCacheState.teammateIdsByPlayerId.set(normalizedCurrentPlayerId, teammateIds);
      }
      return teammateIds;
    }

    const teammateIds = new Set();
    playerRelationshipRepository
      .listRelationships({
        includeInactive: false,
        readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
      })
      .forEach((relationship) => {
        if (relationship.playerAId === normalizedCurrentPlayerId) {
          teammateIds.add(relationship.playerBId);
        } else if (relationship.playerBId === normalizedCurrentPlayerId) {
          teammateIds.add(relationship.playerAId);
        }
      });

    if (canUseTeammateCache) {
      searchCacheState.teammateIdsByPlayerId.set(normalizedCurrentPlayerId, teammateIds);
    }
    return teammateIds;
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
    const activePlayerName = currentPlayer?.displayName ?? match.currentPlayerId;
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
        participantLabels.get(match.activeTurnParticipantId) ?? match.activeTurnParticipantId,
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
          participantLabels.get(matchParticipant.participantId) ?? matchParticipant.participantId,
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

  function scoreCandidate({
    candidate,
    compactQuery,
    currentPlayerTeammateIds,
    queryTokens,
    rawQuery,
    usedPlayerIds
  }) {
    if (
      typeof candidate?.canonicalPlayerId !== 'string' ||
      candidate.canonicalPlayerId.trim().length === 0 ||
      usedPlayerIds.has(candidate.canonicalPlayerId)
    ) {
      return null;
    }

    const candidateId = candidate.canonicalPlayerId.trim();
    const { candidateTokens, compactCandidate, normalizedCandidate } = candidateSearchIndex.get(
      candidate
    );
    if (!normalizedCandidate) {
      return null;
    }

    let primaryScore = null;
    let fuzzyDistance = 0;

    if (normalizedCandidate === rawQuery) {
      primaryScore = 0;
    } else if (compactCandidate === compactQuery) {
      primaryScore = 1;
    } else if (normalizedCandidate.startsWith(rawQuery)) {
      primaryScore = 2;
    } else if (compactCandidate.startsWith(compactQuery)) {
      primaryScore = 3;
    } else if (scoreTokenPrefixMatch(candidateTokens, queryTokens)) {
      primaryScore = 4;
    } else if (
      rawQuery.length >= SUBSTRING_MATCH_MIN_QUERY_LENGTH &&
      scoreTokenSubstringMatch(normalizedCandidate, queryTokens)
    ) {
      primaryScore = 5;
    } else if (compactQuery.length >= FUZZY_TOKEN_MATCH_MIN_QUERY_LENGTH) {
      const tokenDistance = scoreFuzzyTokenMatch(candidateTokens, queryTokens);
      if (tokenDistance !== null) {
        primaryScore = 6;
        fuzzyDistance = tokenDistance;
      } else if (compactCandidate.startsWith(compactQuery[0])) {
        const compactDistance = scoreCompactFuzzyMatch(compactCandidate, compactQuery);
        if (compactDistance !== null) {
          primaryScore = 7;
          fuzzyDistance = compactDistance;
        }
      }
    }

    if (primaryScore === null) {
      return null;
    }

    return {
      fuzzyDistance,
      teammateBoost: currentPlayerTeammateIds.has(candidateId) ? 0 : 1,
      value: primaryScore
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
      const normalizedQuery = normalizeSearchText(query);

      if (!normalizedQuery) {
        return {
          candidates: []
        };
      }

      if (normalizedQuery.length < MIN_SEARCH_QUERY_LENGTH) {
        return {
          candidates: []
        };
      }

      const compactQuery = compactSearchText(normalizedQuery);
      const queryTokens = normalizedQuery.split(' ').filter(Boolean);
      const currentPlayerTeammateIds = resolveCurrentPlayerTeammateIds(match.currentPlayerId);
      const usedPlayerIds = new Set(match.chainPlayerIds);
      const normalizedLimit = clampLimit(limit);
      const topCandidates = [];

      readCanonicalPlayersForSearch().forEach((candidate) => {
        const score = scoreCandidate({
          candidate,
          compactQuery,
          currentPlayerTeammateIds,
          queryTokens,
          rawQuery: normalizedQuery,
          usedPlayerIds
        });
        if (!score) {
          return;
        }

        insertTopCandidate(
          topCandidates,
          {
            birthYear: Number.isInteger(candidate.sourceAttributes?.birthYear)
              ? candidate.sourceAttributes.birthYear
              : undefined,
            canonicalPlayerId: candidate.canonicalPlayerId,
            displayName: candidate.displayName,
            position:
              typeof candidate.sourceAttributes?.position === 'string'
                ? candidate.sourceAttributes.position
                : undefined,
            score,
            seasonLabel:
              typeof candidate.sourceAttributes?.seasonLabel === 'string'
                ? candidate.sourceAttributes.seasonLabel
                : undefined,
            teamDisplayName:
              typeof candidate.sourceAttributes?.teamDisplayName === 'string'
                ? candidate.sourceAttributes.teamDisplayName
                : undefined
          },
          normalizedLimit
        );
      });

      const candidates = topCandidates.map((scoredCandidate) => {
        const candidate = { ...scoredCandidate };
        delete candidate.score;
        return candidate;
      });

      return {
        candidates
      };
    },
    setSnapshotAvailability({ isAvailable, matchId }) {
      snapshotAvailabilityByMatchId.set(matchId, Boolean(isAvailable));
      return snapshotAvailabilityByMatchId.get(matchId);
    }
  };
}
/* c8 ignore stop */
