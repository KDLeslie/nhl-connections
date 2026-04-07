/* Purpose: Orchestrate UC-28 ranked queue entry, widening search, assignment, timeout, and recovery. */
import { randomUUID } from 'node:crypto';
import {
  MATCH_ASSIGNMENT_ATTEMPT_STATE,
  MATCH_ASSIGNMENT_FAILURE_REASON
} from '../../models/matchmaking/matchAssignmentAttemptModel.js';
import {
  createMatchmakingNotification,
  mapNotificationTypeToEventType,
  MATCHMAKING_NOTIFICATION_TYPE
} from '../../models/matchmaking/matchmakingNotificationModel.js';
import {
  createMatchmakingOperationalEvent,
  MATCHMAKING_OPERATIONAL_EVENT_TYPE
} from '../../models/matchmaking/matchmakingOperationalEventModel.js';
import {
  createMatchmakingSearchPolicy,
  deriveBandLevelFromElapsedSeconds
} from '../../models/matchmaking/matchmakingSearchPolicyModel.js';
import {
  createRankedMatchmakingRequest,
  isTerminalRankedMatchmakingState,
  RANKED_MATCHMAKING_RATING_STATUS,
  RANKED_MATCHMAKING_REQUEST_STATUS
} from '../../models/matchmaking/rankedMatchmakingRequestModel.js';

function readWaitProgressSeconds(request, occurredAt) {
  return Math.max(
    0,
    Math.floor((new Date(occurredAt).getTime() - new Date(request.enteredQueueAt).getTime()) / 1000)
  );
}

function readOverrideValue(overrides, key) {
  if (overrides instanceof Map) {
    return overrides.get(key);
  }

  if (Array.isArray(overrides)) {
    const match = overrides.find((item) => item?.key === key);
    return match ? match.value : undefined;
  }

  if (overrides && typeof overrides === 'object') {
    return overrides[key];
  }

  return undefined;
}

function isMarkedUnavailable(testControls, playerId) {
  const unavailable = testControls.rankedMatchmakingUnavailablePlayerIds;

  if (unavailable instanceof Set) {
    return unavailable.has(playerId);
  }

  if (Array.isArray(unavailable)) {
    return unavailable.includes(playerId);
  }

  if (unavailable && typeof unavailable === 'object') {
    return Boolean(unavailable[playerId]);
  }

  return false;
}

function readSearchingStateFromPolicy(policy) {
  return Number(policy.activeBandLevel) > 0
    ? RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND
    : RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND;
}

/**
 * Create ranked queue orchestration service.
 * @param {{
 *   clock?: { now: () => Date },
 *   playerCompetitiveProfileModel: ReturnType<import('../../models/player-competitive-profile.js').createPlayerCompetitiveProfileModel>,
 *   rankedMatchmakingRecoveryService: ReturnType<import('./rankedMatchmakingRecoveryService.js').createRankedMatchmakingRecoveryService>,
 *   rankedMatchmakingRepository: ReturnType<import('../../repositories/matchmaking/rankedMatchmakingRepository.js').createRankedMatchmakingRepository>,
 *   rankedMatchmakingSelectionService: ReturnType<import('./rankedMatchmakingSelectionService.js').createRankedMatchmakingSelectionService>,
 *   rankedMatchmakingTelemetryService: ReturnType<import('./rankedMatchmakingTelemetryService.js').createRankedMatchmakingTelemetryService>,
 *   rankedMatchmakingEventPublisher: ReturnType<import('../../realtime/matchmaking/rankedMatchmakingEventPublisher.js').createRankedMatchmakingEventPublisher>,
 *   searchConfig?: {
 *     allowEstablishedFallback?: boolean,
 *     expansionBandStep?: number,
 *     expansionIntervalSeconds?: number,
 *     initialBandValue?: number,
 *     timeoutSeconds?: number
 *   },
 *   testControls?: Record<string, unknown>
 * }} options
 */
export function createRankedMatchmakingQueueService({
  clock = { now: () => new Date() },
  playerCompetitiveProfileModel,
  rankedMatchmakingRecoveryService,
  rankedMatchmakingRepository,
  rankedMatchmakingSelectionService,
  rankedMatchmakingTelemetryService,
  rankedMatchmakingEventPublisher,
  searchConfig = {},
  testControls = {}
}) {
  const normalizedSearchConfig = {
    allowEstablishedFallback: searchConfig.allowEstablishedFallback ?? true,
    expansionBandStep: searchConfig.expansionBandStep ?? 100,
    expansionIntervalSeconds: searchConfig.expansionIntervalSeconds ?? 15,
    initialBandValue: searchConfig.initialBandValue ?? 100,
    timeoutSeconds: searchConfig.timeoutSeconds ?? 45
  };

  function resolveRatingContext(accountId) {
    const profile = playerCompetitiveProfileModel.findByAccountId(accountId);
    const overrideStatus = readOverrideValue(testControls.rankedMatchmakingRatingStatusByAccountId, accountId);
    const overrideRatingValue = readOverrideValue(testControls.rankedMatchmakingRatingValueByAccountId, accountId);

    const ratingStatus =
      overrideStatus ??
      (profile
        ? RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED
        : RANKED_MATCHMAKING_RATING_STATUS.UNRATED);

    if (ratingStatus !== RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED) {
      return {
        ratingStatus,
        ratingValue: overrideRatingValue ?? null
      };
    }

    return {
      ratingStatus,
      ratingValue:
        typeof overrideRatingValue === 'number' ? overrideRatingValue : Number(profile?.eloRating ?? 1000)
    };
  }

  function publishNotification(notification, playerId) {
    rankedMatchmakingEventPublisher.publish({
      eventType: mapNotificationTypeToEventType(notification.notificationType),
      payload: {
        matchId: notification.matchId,
        messageCode: notification.messageCode,
        occurredAt: notification.occurredAt,
        participantId: notification.participantId ?? null,
        requestId: notification.requestId,
        waitProgressSeconds: notification.waitProgressSeconds
      },
      playerId,
      requestId: notification.requestId
    });
  }

  function recordNotification({ notificationType, occurredAt, request, waitProgressSeconds = null }) {
    const latestNotification = rankedMatchmakingRepository.readLatestNotification(request.requestId);
    if (latestNotification?.notificationType === notificationType) {
      return latestNotification;
    }

    const notification = createMatchmakingNotification({
      matchId: request.matchId,
      notificationId: randomUUID(),
      notificationType,
      occurredAt,
      requestId: request.requestId,
      waitProgressSeconds
    });

    rankedMatchmakingRepository.recordNotification({
      ...notification,
      participantId: request.participantId ?? null
    });
    publishNotification({
      ...notification,
      participantId: request.participantId ?? null
    }, request.playerId);
    return notification;
  }

  function recordOperationalEvent({ eventType, metadata, occurredAt, request, relatedOpponentRequestId }) {
    rankedMatchmakingRepository.recordOperationalEvent(
      createMatchmakingOperationalEvent({
        eventId: randomUUID(),
        eventType,
        metadata,
        occurredAt,
        relatedOpponentRequestId,
        requestId: request.requestId
      })
    );
  }

  function consumeCreationFailureIfConfigured() {
    if (Number(testControls.rankedMatchmakingCreationFailuresRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.rankedMatchmakingCreationFailuresRemaining -= 1;
    return true;
  }

  function updateWaitProgress(request, occurredAt) {
    return rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
      ...current,
      waitProgressSeconds: readWaitProgressSeconds(current, occurredAt)
    }));
  }

  function resolveTimeout(request, occurredAt) {
    const timedOutRequest = rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
      ...current,
      lastStateChangedAt: occurredAt,
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT,
      waitProgressSeconds: readWaitProgressSeconds(current, occurredAt)
    }));

    recordNotification({
      notificationType: MATCHMAKING_NOTIFICATION_TYPE.NO_MATCH_FOUND,
      occurredAt,
      request: timedOutRequest,
      waitProgressSeconds: timedOutRequest.waitProgressSeconds
    });
    recordOperationalEvent({
      eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.REQUEST_TIMED_OUT,
      metadata: {
        timeoutAt: timedOutRequest.timeoutAt
      },
      occurredAt,
      request: timedOutRequest,
      relatedOpponentRequestId: null
    });
    rankedMatchmakingTelemetryService.recordTimeout({
      requestId: timedOutRequest.requestId,
      waitProgressSeconds: timedOutRequest.waitProgressSeconds
    });

    return timedOutRequest;
  }

  function expandBandIfNeeded({ occurredAt, request, searchPolicy }) {
    const waitProgressSeconds = readWaitProgressSeconds(request, occurredAt);
    const nextBandLevel = deriveBandLevelFromElapsedSeconds(searchPolicy, waitProgressSeconds);

    if (nextBandLevel <= Number(searchPolicy.activeBandLevel)) {
      return {
        request,
        searchPolicy
      };
    }

    const expandedPolicy = rankedMatchmakingRepository.updateSearchPolicy(searchPolicy.requestId, (policy) => ({
      ...policy,
      activeBandLevel: nextBandLevel,
      activeBandState: 'expanded',
      lastExpandedAt: occurredAt
    }));
    const expandedRequest = rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
      ...current,
      lastStateChangedAt: occurredAt,
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND,
      waitProgressSeconds
    }));

    recordNotification({
      notificationType: MATCHMAKING_NOTIFICATION_TYPE.SEARCH_EXPANDED,
      occurredAt,
      request: expandedRequest,
      waitProgressSeconds
    });
    recordOperationalEvent({
      eventType: MATCHMAKING_OPERATIONAL_EVENT_TYPE.SEARCH_BAND_EXPANDED,
      metadata: {
        activeBandLevel: nextBandLevel
      },
      occurredAt,
      request: expandedRequest,
      relatedOpponentRequestId: null
    });

    return {
      request: expandedRequest,
      searchPolicy: expandedPolicy
    };
  }

  function ensureSearchingState({ occurredAt, request, searchPolicy }) {
    const expectedSearchState = readSearchingStateFromPolicy(searchPolicy);
    if (request.searchState === expectedSearchState) {
      return request;
    }

    return rankedMatchmakingRepository.updateRequest(request.requestId, (current) => ({
      ...current,
      lastStateChangedAt: occurredAt,
      searchState: expectedSearchState,
      waitProgressSeconds: readWaitProgressSeconds(current, occurredAt)
    }));
  }

  function tryResolveAssignment({ occurredAt, request, selectedOpponentRequest, searchPolicy }) {
    const freshRequest = rankedMatchmakingRepository.getRequest(request.requestId);
    const freshOpponent = rankedMatchmakingRepository.getRequest(selectedOpponentRequest.requestId);

    if (!freshRequest || !freshOpponent) {
      return;
    }

    if (isTerminalRankedMatchmakingState(freshRequest.searchState) || isTerminalRankedMatchmakingState(freshOpponent.searchState)) {
      return;
    }

    const assignmentAttempt = rankedMatchmakingRecoveryService.createAttempt({
      request: freshRequest,
      selectedAt: occurredAt,
      selectedOpponentRequestId: freshOpponent.requestId
    });

    const reserved = rankedMatchmakingRepository.reservePlayers({
      assignmentAttemptId: assignmentAttempt.assignmentAttemptId,
      playerIds: [freshRequest.playerId, freshOpponent.playerId]
    });

    if (!reserved) {
      rankedMatchmakingRecoveryService.suppressDuplicateAssignment({
        occurredAt,
        opponentRequest: freshOpponent,
        request: freshRequest
      });
      rankedMatchmakingRepository.updateAssignmentAttempt(
        assignmentAttempt.assignmentAttemptId,
        (attempt) => ({
          ...attempt,
          attemptState: MATCH_ASSIGNMENT_ATTEMPT_STATE.ABANDONED,
          failureReason: MATCH_ASSIGNMENT_FAILURE_REASON.DUPLICATE_ASSIGNMENT_SUPPRESSED,
          resolvedAt: occurredAt
        })
      );
      return;
    }

    rankedMatchmakingRepository.updateRequest(freshRequest.requestId, (current) => ({
      ...current,
      lastStateChangedAt: occurredAt,
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      waitProgressSeconds: readWaitProgressSeconds(current, occurredAt)
    }));
    rankedMatchmakingRepository.updateRequest(freshOpponent.requestId, (current) => ({
      ...current,
      lastStateChangedAt: occurredAt,
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      waitProgressSeconds: readWaitProgressSeconds(current, occurredAt)
    }));

    if (
      isMarkedUnavailable(testControls, freshRequest.playerId) ||
      isMarkedUnavailable(testControls, freshOpponent.playerId)
    ) {
      rankedMatchmakingRecoveryService.abandonAssignment({
        activeBandLevel: searchPolicy.activeBandLevel,
        attemptId: assignmentAttempt.assignmentAttemptId,
        occurredAt,
        opponentRequest: freshOpponent,
        reason: MATCH_ASSIGNMENT_FAILURE_REASON.PLAYER_BECAME_UNAVAILABLE,
        request: freshRequest
      });
      return;
    }

    if (consumeCreationFailureIfConfigured()) {
      rankedMatchmakingRecoveryService.recoverFromCreationFailure({
        attemptId: assignmentAttempt.assignmentAttemptId,
        occurredAt,
        opponentRequest: freshOpponent,
        request: freshRequest
      });
      return;
    }

    const matchId = `match-${randomUUID()}`;
    rankedMatchmakingRecoveryService.resolveSuccessfulAssignment({
      attemptId: assignmentAttempt.assignmentAttemptId,
      matchId,
      occurredAt,
      opponentRequest: freshOpponent,
      request: freshRequest
    });
  }

  function processRequest(requestId) {
    const request = rankedMatchmakingRepository.getRequest(requestId);
    if (!request) {
      return null;
    }

    if (isTerminalRankedMatchmakingState(request.searchState)) {
      return request;
    }

    const searchPolicy = rankedMatchmakingRepository.getSearchPolicy(request.requestId);
    const occurredAt = clock.now().toISOString();
    const requestWithProgress = updateWaitProgress(request, occurredAt);

    if (requestWithProgress.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT) {
      return requestWithProgress;
    }

    if (new Date(occurredAt).getTime() >= new Date(requestWithProgress.timeoutAt).getTime()) {
      return resolveTimeout(requestWithProgress, occurredAt);
    }

    const expanded = expandBandIfNeeded({
      occurredAt,
      request: requestWithProgress,
      searchPolicy
    });
    const searchableRequest = ensureSearchingState({
      occurredAt,
      request: expanded.request,
      searchPolicy: expanded.searchPolicy
    });

    const candidateRequests = rankedMatchmakingRepository.listActiveSearchRequests({
      excludePlayerId: searchableRequest.playerId
    });

    const { candidateSet, selectedCandidateRequest } = rankedMatchmakingSelectionService.evaluate({
      candidateRequests,
      request: searchableRequest,
      searchPolicy: expanded.searchPolicy,
      selectedAt: occurredAt
    });
    rankedMatchmakingRepository.addCandidateSet(candidateSet);

    if (!selectedCandidateRequest) {
      recordNotification({
        notificationType:
          searchableRequest.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND
            ? MATCHMAKING_NOTIFICATION_TYPE.SEARCH_EXPANDED
            : MATCHMAKING_NOTIFICATION_TYPE.SEARCHING,
        occurredAt,
        request: searchableRequest,
        waitProgressSeconds: searchableRequest.waitProgressSeconds
      });

      return searchableRequest;
    }

    tryResolveAssignment({
      occurredAt,
      request: searchableRequest,
      searchPolicy: expanded.searchPolicy,
      selectedOpponentRequest: selectedCandidateRequest
    });

    return rankedMatchmakingRepository.getRequest(searchableRequest.requestId);
  }

  return {
    closeRequest({ requestId }) {
      const existing = rankedMatchmakingRepository.getRequest(requestId);
      if (!existing) {
        return null;
      }

      if (existing.searchState === RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED) {
        return existing;
      }

      return rankedMatchmakingRepository.updateRequest(requestId, (request) => ({
        ...request,
        lastStateChangedAt: clock.now().toISOString(),
        searchState: RANKED_MATCHMAKING_REQUEST_STATUS.CLOSED
      }));
    },
    enterQueue({ accountId }) {
      const playerId = `account:${accountId}`;
      const activeRequest = rankedMatchmakingRepository.findActiveRequestByPlayerId(playerId);
      if (activeRequest) {
        return {
          duplicated: true,
          request: processRequest(activeRequest.requestId),
          searchPolicy: rankedMatchmakingRepository.getSearchPolicy(activeRequest.requestId)
        };
      }

      const now = clock.now();
      const enteredQueueAt = now.toISOString();
      const timeoutAt = new Date(
        now.getTime() + Number(normalizedSearchConfig.timeoutSeconds) * 1000
      ).toISOString();
      const ratingContext = resolveRatingContext(accountId);
      const createdRequest = rankedMatchmakingRepository.createRequest(
        createRankedMatchmakingRequest({
          enteredQueueAt,
          playerId,
          ratingStatus: ratingContext.ratingStatus,
          ratingValue: ratingContext.ratingValue,
          requestId: randomUUID(),
          searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND,
          timeoutAt,
          waitProgressSeconds: 0
        })
      );
      const searchPolicy = rankedMatchmakingRepository.saveSearchPolicy(
        createMatchmakingSearchPolicy({
          activeBandLevel: 0,
          allowEstablishedFallback: normalizedSearchConfig.allowEstablishedFallback,
          expansionBandStep: normalizedSearchConfig.expansionBandStep,
          expansionEligible: true,
          expansionIntervalSeconds: normalizedSearchConfig.expansionIntervalSeconds,
          initialBandValue: normalizedSearchConfig.initialBandValue,
          policyId: randomUUID(),
          preferProvisionalOpponents:
            ratingContext.ratingStatus !== RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
          provisionalPolicyApplied:
            ratingContext.ratingStatus !== RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
          requestId: createdRequest.requestId
        })
      );

      const processedRequest = processRequest(createdRequest.requestId);
      return {
        duplicated: false,
        request: processedRequest,
        searchPolicy: rankedMatchmakingRepository.getSearchPolicy(searchPolicy.requestId)
      };
    },
    getRequest(requestId) {
      return rankedMatchmakingRepository.getRequest(requestId);
    },
    getRequestArtifacts(requestId) {
      return {
        latestCandidateSet: rankedMatchmakingRepository.readLatestCandidateSet(requestId),
        latestNotification: rankedMatchmakingRepository.readLatestNotification(requestId),
        searchPolicy: rankedMatchmakingRepository.getSearchPolicy(requestId)
      };
    },
    listEventsForPlayer(playerId) {
      return rankedMatchmakingEventPublisher.listEventsForPlayer(playerId);
    },
    listRequests() {
      return rankedMatchmakingRepository.listAllRequests();
    },
    processRequest,
    processSearchTick() {
      const activeRequests = rankedMatchmakingRepository.listActiveSearchRequests();

      for (const activeRequest of activeRequests) {
        processRequest(activeRequest.requestId);
      }

      return rankedMatchmakingRepository.listAllRequests();
    },
    refreshRequest(requestId) {
      return processRequest(requestId);
    },
    setConnectionQuality({ leftPlayerId, quality, rightPlayerId }) {
      rankedMatchmakingRepository.setConnectionQuality(leftPlayerId, rightPlayerId, quality);
    }
  };
}
