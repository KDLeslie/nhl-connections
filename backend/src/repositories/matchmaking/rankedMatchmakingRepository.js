/* Purpose: Persist UC-28 ranked queue runtime state, candidate evaluations, and assignment reservations in memory. */
import {
  isTerminalRankedMatchmakingState,
  RANKED_MATCHMAKING_REQUEST_STATUS
} from '../../models/matchmaking/rankedMatchmakingRequestModel.js';

function cloneValue(value) {
  return structuredClone(value);
}

function createPairKey(left, right) {
  return [String(left), String(right)].sort().join('::');
}

function isSearchableRequest(request) {
  return (
    request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.QUEUED ||
    request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND ||
    request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND ||
    request.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE
  );
}

/**
 * Create the ranked matchmaking runtime repository.
 * @param {{
 *   connectionQualityByPair?: Record<string, number>,
 *   defaultConnectionQuality?: number
 * }} options
 */
export function createRankedMatchmakingRepository({
  connectionQualityByPair = {},
  defaultConnectionQuality = 50
} = {}) {
  const requestsById = new Map();
  const activeRequestByPlayerId = new Map();
  const searchPolicyByRequestId = new Map();
  const candidateSetsByRequestId = new Map();
  const assignmentAttemptsById = new Map();
  const notificationsByRequestId = new Map();
  const operationalEventsByRequestId = new Map();

  const reservedAssignmentByPlayerId = new Map();
  const reservedPlayersByAssignmentId = new Map();
  const connectionQualityByPairKey = new Map(
    Object.entries(connectionQualityByPair).map(([pairKey, quality]) => [pairKey, Number(quality)])
  );

  function readRequest(requestId) {
    const request = requestsById.get(requestId);
    return request ? cloneValue(request) : null;
  }

  function persistRequest(request) {
    requestsById.set(request.requestId, cloneValue(request));
    if (isTerminalRankedMatchmakingState(request.searchState)) {
      activeRequestByPlayerId.delete(request.playerId);
    } else {
      activeRequestByPlayerId.set(request.playerId, request.requestId);
    }

    return readRequest(request.requestId);
  }

  return {
    addCandidateSet(candidateSet) {
      const candidateSets = candidateSetsByRequestId.get(candidateSet.requestId) ?? [];
      candidateSets.push(cloneValue(candidateSet));
      candidateSetsByRequestId.set(candidateSet.requestId, candidateSets);
      return cloneValue(candidateSet);
    },
    createAssignmentAttempt(assignmentAttempt) {
      assignmentAttemptsById.set(
        assignmentAttempt.assignmentAttemptId,
        cloneValue(assignmentAttempt)
      );
      return this.getAssignmentAttempt(assignmentAttempt.assignmentAttemptId);
    },
    createRequest(request) {
      if (requestsById.has(request.requestId)) {
        return null;
      }

      return persistRequest(request);
    },
    findActiveRequestByPlayerId(playerId) {
      const requestId = activeRequestByPlayerId.get(playerId);
      const request = requestId ? readRequest(requestId) : null;
      if (request && !isTerminalRankedMatchmakingState(request.searchState)) {
        return request;
      }

      activeRequestByPlayerId.delete(playerId);
      return null;
    },
    getAssignmentAttempt(assignmentAttemptId) {
      const attempt = assignmentAttemptsById.get(assignmentAttemptId);
      return attempt ? cloneValue(attempt) : null;
    },
    getRequest(requestId) {
      return readRequest(requestId);
    },
    getSearchPolicy(requestId) {
      const policy = searchPolicyByRequestId.get(requestId);
      return policy ? cloneValue(policy) : null;
    },
    isPlayerReserved(playerId) {
      return reservedAssignmentByPlayerId.has(playerId);
    },
    listActiveSearchRequests({ excludePlayerId = null } = {}) {
      return [...requestsById.values()]
        .filter((request) => isSearchableRequest(request))
        .filter((request) => (excludePlayerId ? request.playerId !== excludePlayerId : true))
        .map(cloneValue);
    },
    listAllRequests() {
      return [...requestsById.values()].map(cloneValue);
    },
    listAssignmentAttempts() {
      return [...assignmentAttemptsById.values()].map(cloneValue);
    },
    listNotifications(requestId) {
      return (notificationsByRequestId.get(requestId) ?? []).map(cloneValue);
    },
    listOperationalEvents(requestId) {
      return (operationalEventsByRequestId.get(requestId) ?? []).map(cloneValue);
    },
    readConnectionQuality(leftPlayerId, rightPlayerId) {
      return (
        connectionQualityByPairKey.get(createPairKey(leftPlayerId, rightPlayerId)) ??
        Number(defaultConnectionQuality)
      );
    },
    readLatestCandidateSet(requestId) {
      const candidateSets = candidateSetsByRequestId.get(requestId) ?? [];
      return candidateSets.length > 0 ? cloneValue(candidateSets[candidateSets.length - 1]) : null;
    },
    readLatestNotification(requestId) {
      const notifications = notificationsByRequestId.get(requestId) ?? [];
      return notifications.length > 0 ? cloneValue(notifications[notifications.length - 1]) : null;
    },
    recordNotification(notification) {
      const notifications = notificationsByRequestId.get(notification.requestId) ?? [];
      notifications.push(cloneValue(notification));
      notificationsByRequestId.set(notification.requestId, notifications);
      return cloneValue(notification);
    },
    recordOperationalEvent(event) {
      const events = operationalEventsByRequestId.get(event.requestId) ?? [];
      events.push(cloneValue(event));
      operationalEventsByRequestId.set(event.requestId, events);
      return cloneValue(event);
    },
    releaseReservedPlayers(assignmentAttemptId) {
      const reservedPlayers = reservedPlayersByAssignmentId.get(assignmentAttemptId) ?? [];

      for (const playerId of reservedPlayers) {
        if (reservedAssignmentByPlayerId.get(playerId) === assignmentAttemptId) {
          reservedAssignmentByPlayerId.delete(playerId);
        }
      }

      reservedPlayersByAssignmentId.delete(assignmentAttemptId);
    },
    reservePlayers({ assignmentAttemptId, playerIds }) {
      if (playerIds.some((playerId) => reservedAssignmentByPlayerId.has(playerId))) {
        return false;
      }

      for (const playerId of playerIds) {
        reservedAssignmentByPlayerId.set(playerId, assignmentAttemptId);
      }
      reservedPlayersByAssignmentId.set(assignmentAttemptId, [...playerIds]);
      return true;
    },
    saveSearchPolicy(policy) {
      searchPolicyByRequestId.set(policy.requestId, cloneValue(policy));
      return this.getSearchPolicy(policy.requestId);
    },
    setConnectionQuality(leftPlayerId, rightPlayerId, quality) {
      connectionQualityByPairKey.set(
        createPairKey(leftPlayerId, rightPlayerId),
        Number(quality)
      );
    },
    updateAssignmentAttempt(assignmentAttemptId, updater) {
      const currentAttempt = assignmentAttemptsById.get(assignmentAttemptId);
      if (!currentAttempt) {
        return null;
      }

      const nextAttempt = updater(cloneValue(currentAttempt));
      assignmentAttemptsById.set(assignmentAttemptId, cloneValue(nextAttempt));
      return this.getAssignmentAttempt(assignmentAttemptId);
    },
    updateRequest(requestId, updater) {
      const currentRequest = requestsById.get(requestId);
      if (!currentRequest) {
        return null;
      }

      const nextRequest = updater(cloneValue(currentRequest));
      return persistRequest(nextRequest);
    },
    updateSearchPolicy(requestId, updater) {
      const currentPolicy = searchPolicyByRequestId.get(requestId);
      if (!currentPolicy) {
        return null;
      }

      const nextPolicy = updater(cloneValue(currentPolicy));
      searchPolicyByRequestId.set(requestId, cloneValue(nextPolicy));
      return this.getSearchPolicy(requestId);
    }
  };
}
