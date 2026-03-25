/* Purpose: Orchestrate UC-41 concurrent-matchmaking request intake, queueing, outage recovery, and admin visibility. */
import { randomUUID } from 'node:crypto';
import {
  createPolicyProfilePayload,
  isActiveMatchmakingStatus,
  isTerminalMatchmakingStatus,
  MATCHMAKING_AVAILABILITY_MODE,
  MATCHMAKING_ELIGIBILITY_STATE,
  MATCHMAKING_EVENT_TYPE,
  MATCHMAKING_FAILURE_REASON,
  MATCHMAKING_POLICY,
  MATCHMAKING_STATUS,
  MATCHMAKING_TRIGGER_TYPE
} from '../policy/matchmakingPolicy.js';

function differenceInSeconds(left, right) {
  return Math.max(0, Math.floor((new Date(left).getTime() - new Date(right).getTime()) / 1000));
}

function percentile(values, targetPercentile) {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((targetPercentile / 100) * sorted.length) - 1)
  );
  return sorted[index];
}

function clone(value) {
  return structuredClone(value);
}

function createRequestSnapshot(request) {
  return {
    eligibleForRetry:
      request.eligibilityState === MATCHMAKING_ELIGIBILITY_STATE.ELIGIBLE_FOR_RETRY,
    expiresAt: request.expiryAt ?? null,
    failureReason: request.failureReason ?? null,
    matchId: request.matchId ?? null,
    queuePosition: request.queuePosition ?? null,
    requestId: request.requestId,
    retryDeadlineAt: request.recoveryRetryDeadlineAt ?? null,
    status: request.status
  };
}

/**
 * Create the concurrent matchmaking runtime service.
 * @param {{
 *   clock?: { now: () => Date },
 *   testControls?: Record<string, unknown>
 * }} options
 */
export function createConcurrentMatchmakingService({
  clock = { now: () => new Date() },
  testControls = {}
} = {}) {
  const requestsById = new Map();
  const requestIdsBySessionKey = new Map();
  const latestRequestIdBySessionKey = new Map();
  const queueOrder = [];
  const eventsByPlayerId = new Map();
  const activeMatchIds = new Set();
  const matchedLatencySeconds = [];
  const failureHistory = [];
  let throttleCount = 0;
  let duplicateResolutionRecords = [];
  let availabilityState = {
    enteredAt: clock.now().toISOString(),
    entryWindowSamples: [],
    exitWindowSamples: [],
    mode: MATCHMAKING_AVAILABILITY_MODE.AVAILABLE,
    triggerType: MATCHMAKING_TRIGGER_TYPE.NONE
  };

  function nowIso() {
    return clock.now().toISOString();
  }

  function listQueuedRequestIds() {
    return queueOrder.filter((requestId) => {
      const request = requestsById.get(requestId);
      return request && request.status === MATCHMAKING_STATUS.QUEUED;
    });
  }

  function storeEvent(playerId, eventType, payload) {
    const events = eventsByPlayerId.get(playerId) ?? [];
    events.push({
      eventType,
      payload: clone(payload),
      requestId: payload.requestId
    });
    eventsByPlayerId.set(playerId, events);
  }

  function updateQueuePositions() {
    listQueuedRequestIds().forEach((requestId, index) => {
      const request = requestsById.get(requestId);
      if (request) {
        request.queuePosition = index + 1;
      }
    });
  }

  function clearActivePointerIfNeeded(request) {
    const activeRequestId = requestIdsBySessionKey.get(request.sessionKey);
    if (activeRequestId === request.requestId && !isActiveMatchmakingStatus(request.status)) {
      requestIdsBySessionKey.delete(request.sessionKey);
    }
  }

  function markTerminal(request, status, overrides = {}) {
    request.status = status;
    request.terminalizedAt = overrides.terminalizedAt ?? nowIso();
    request.failureReason = overrides.failureReason ?? request.failureReason ?? null;
    request.eligibilityState =
      overrides.eligibilityState ?? MATCHMAKING_ELIGIBILITY_STATE.INELIGIBLE_TERMINAL;
    request.recoveryRetryDeadlineAt = overrides.recoveryRetryDeadlineAt ?? request.recoveryRetryDeadlineAt ?? null;
    request.queuePosition = null;
    clearActivePointerIfNeeded(request);
    return request;
  }

  function expireQueuedRequest(request, reason = MATCHMAKING_FAILURE_REASON.CAPACITY_EXPIRED) {
    markTerminal(request, MATCHMAKING_STATUS.EXPIRED, {
      failureReason: reason
    });
    failureHistory.push({
      occurredAt: request.terminalizedAt,
      plannedUnavailabilityExcluded: false,
      requestId: request.requestId,
      successful: false
    });
    storeEvent(request.playerId, MATCHMAKING_EVENT_TYPE.EXPIRED, {
      message: 'Your matchmaking request expired before a match could be assigned.',
      occurredAt: request.terminalizedAt,
      requestId: request.requestId
    });
  }

  function reflectDuplicate(request) {
    duplicateResolutionRecords.push({
      incomingRequestFingerprint: request.sessionKey,
      resolutionId: randomUUID(),
      resolutionType: isActiveMatchmakingStatus(request.status)
        ? 'active_idempotent'
        : 'terminal_reflection',
      resolvedAt: nowIso(),
      resolvedToRequestId: request.requestId
    });
    return clone(request);
  }

  function shouldReflectRecentTerminal(request) {
    if (!request || !isTerminalMatchmakingStatus(request.status) || !request.terminalizedAt) {
      return false;
    }

    return (
      differenceInSeconds(nowIso(), request.terminalizedAt) <=
      MATCHMAKING_POLICY.terminalDuplicateReflectionWindowSeconds
    );
  }

  function assignPair(leftRequest, rightRequest, selectedAt) {
    const matchId = `match-${randomUUID()}`;
    activeMatchIds.add(matchId);

    for (const request of [leftRequest, rightRequest]) {
      request.matchId = matchId;
      markTerminal(request, MATCHMAKING_STATUS.MATCHED, {
        terminalizedAt: selectedAt
      });
      matchedLatencySeconds.push(differenceInSeconds(selectedAt, request.submittedAt));
      failureHistory.push({
        occurredAt: selectedAt,
        plannedUnavailabilityExcluded: false,
        requestId: request.requestId,
        successful: true
      });
      storeEvent(request.playerId, MATCHMAKING_EVENT_TYPE.ASSIGNED, {
        matchId,
        occurredAt: selectedAt,
        requestId: request.requestId
      });
    }
  }

  function expireDueQueuedRequests({ skipRequestIds = new Set() } = {}) {
    const queuedIds = listQueuedRequestIds();
    for (const requestId of queuedIds) {
      if (skipRequestIds.has(requestId)) {
        continue;
      }

      const request = requestsById.get(requestId);
      if (new Date(nowIso()).getTime() >= new Date(request.expiryAt).getTime()) {
        expireQueuedRequest(request);
      }
    }

    updateQueuePositions();
  }

  function processQueue() {
    if (availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE) {
      return;
    }

    expireDueQueuedRequests();

    while (
      activeMatchIds.size < MATCHMAKING_POLICY.maxConcurrentActiveMatches &&
      listQueuedRequestIds().length >= 2
    ) {
      const queuedIds = listQueuedRequestIds();
      const leftRequest = requestsById.get(queuedIds[0]);
      const rightRequest = requestsById.get(queuedIds[1]);
      const selectedAt = nowIso();
      const selectedIds = new Set([leftRequest.requestId, rightRequest.requestId]);
      expireDueQueuedRequests({
        skipRequestIds: selectedIds
      });

      leftRequest.assignmentSelectedAt = selectedAt;
      rightRequest.assignmentSelectedAt = selectedAt;
      assignPair(leftRequest, rightRequest, selectedAt);
      updateQueuePositions();
    }
  }

  function normalizeFailureRate() {
    const measurableSamples = failureHistory.filter(
      (sample) => sample.plannedUnavailabilityExcluded === false
    );
    if (measurableSamples.length === 0) {
      return 0;
    }

    const failedCount = measurableSamples.filter((sample) => sample.successful === false).length;
    return Number(((failedCount / measurableSamples.length) * 100).toFixed(2));
  }

  function createUnavailableFailureRequest(session) {
    const submittedAt = nowIso();
    const request = {
      assignmentSelectedAt: null,
      disconnectedAt: null,
      expiryAt: null,
      failureReason: MATCHMAKING_FAILURE_REASON.MATCHMAKING_TEMPORARILY_UNAVAILABLE,
      matchId: null,
      playerId: session.playerId,
      queuePosition: null,
      reconnectDeadlineAt: null,
      recoveryRetryDeadlineAt: new Date(
        clock.now().getTime() + MATCHMAKING_POLICY.retryWindowSeconds * 1000
      ).toISOString(),
      requestId: randomUUID(),
      requestedMode: session.requestedMode,
      sessionId: session.sessionId,
      sessionKey: session.sessionKey,
      status: MATCHMAKING_STATUS.FAILED,
      submittedAt,
      terminalizedAt: submittedAt,
      role: session.role,
      eligibilityState: MATCHMAKING_ELIGIBILITY_STATE.ELIGIBLE_FOR_RETRY
    };

    requestsById.set(request.requestId, request);
    latestRequestIdBySessionKey.set(request.sessionKey, request.requestId);
    failureHistory.push({
      occurredAt: submittedAt,
      plannedUnavailabilityExcluded: true,
      requestId: request.requestId,
      successful: false
    });
    return request;
  }

  function createQueuedRequest(session) {
    const submittedAt = nowIso();
    const request = {
      assignmentSelectedAt: null,
      disconnectedAt: null,
      eligibilityState: MATCHMAKING_ELIGIBILITY_STATE.INELIGIBLE_TERMINAL,
      expiryAt: new Date(
        clock.now().getTime() + MATCHMAKING_POLICY.queueExpirySeconds * 1000
      ).toISOString(),
      failureReason: null,
      matchId: null,
      playerId: session.playerId,
      queuePosition: null,
      reconnectDeadlineAt: null,
      recoveryRetryDeadlineAt: null,
      requestId: randomUUID(),
      requestedMode: session.requestedMode,
      sessionId: session.sessionId,
      sessionKey: session.sessionKey,
      status: MATCHMAKING_STATUS.QUEUED,
      submittedAt,
      terminalizedAt: null,
      role: session.role
    };

    requestsById.set(request.requestId, request);
    requestIdsBySessionKey.set(request.sessionKey, request.requestId);
    latestRequestIdBySessionKey.set(request.sessionKey, request.requestId);
    queueOrder.push(request.requestId);
    updateQueuePositions();
    storeEvent(request.playerId, MATCHMAKING_EVENT_TYPE.DELAY_NOTICE, {
      maxQueueWaitSeconds: MATCHMAKING_POLICY.queueExpirySeconds,
      message:
        availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED
          ? 'High demand detected. Your request is queued in FIFO order.'
          : 'Searching for a match.',
      occurredAt: submittedAt,
      requestId: request.requestId
    });
    return request;
  }

  function maybeAutoEnterCapacityMode() {
    if (
      availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.AVAILABLE &&
      requestsById.size >= MATCHMAKING_POLICY.maxSimultaneousRequests
    ) {
      availabilityState = {
        ...availabilityState,
        enteredAt: nowIso(),
        mode: MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED,
        triggerType: MATCHMAKING_TRIGGER_TYPE.UTILIZATION_THRESHOLD
      };
    }
  }

  function closeMissedRetryWindows() {
    for (const request of requestsById.values()) {
      if (
        request.status === MATCHMAKING_STATUS.FAILED &&
        request.failureReason === MATCHMAKING_FAILURE_REASON.MATCHMAKING_TEMPORARILY_UNAVAILABLE &&
        request.recoveryRetryDeadlineAt &&
        new Date(nowIso()).getTime() > new Date(request.recoveryRetryDeadlineAt).getTime()
      ) {
        markTerminal(request, MATCHMAKING_STATUS.CLOSED_NO_RETRY, {
          failureReason: MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED
        });
        storeEvent(request.playerId, MATCHMAKING_EVENT_TYPE.RETRY_WINDOW_CLOSED, {
          message: 'Previous request closed; submit a new matchmaking request.',
          occurredAt: request.terminalizedAt,
          requestId: request.requestId,
          requiredAction: 'submit_new_request'
        });
      }
    }
  }

  function closeMissedReconnectWindows() {
    for (const request of requestsById.values()) {
      if (
        isActiveMatchmakingStatus(request.status) &&
        request.reconnectDeadlineAt &&
        new Date(nowIso()).getTime() > new Date(request.reconnectDeadlineAt).getTime()
      ) {
        markTerminal(request, MATCHMAKING_STATUS.CLOSED_NO_RETRY, {
          failureReason: MATCHMAKING_FAILURE_REASON.DISCONNECT_TIMEOUT
        });
      }
    }
    updateQueuePositions();
  }

  function getRequest(requestId) {
    closeMissedRetryWindows();
    closeMissedReconnectWindows();
    expireDueQueuedRequests();
    const request = requestsById.get(requestId);
    return request ? clone(request) : null;
  }

  return {
    closeActiveMatch(matchId) {
      activeMatchIds.delete(matchId);
      processQueue();
    },
    createPolicyProfilePayload,
    disconnectRequest(requestId) {
      const request = requestsById.get(requestId);
      if (!request || !isActiveMatchmakingStatus(request.status)) {
        return null;
      }

      request.disconnectedAt = nowIso();
      request.reconnectDeadlineAt = new Date(
        clock.now().getTime() + MATCHMAKING_POLICY.reconnectWindowSeconds * 1000
      ).toISOString();
      return clone(request);
    },
    getAvailabilityState() {
      return clone(availabilityState);
    },
    getOperationalSummary() {
      closeMissedRetryWindows();
      closeMissedReconnectWindows();
      expireDueQueuedRequests();

      const queuedRequests = listQueuedRequestIds().map((requestId) => requestsById.get(requestId));
      const queueWaits = queuedRequests
        .filter(Boolean)
        .map((request) => differenceInSeconds(nowIso(), request.submittedAt));
      const failureRatePercent = normalizeFailureRate();

      return {
        availabilityMode: availabilityState.mode,
        capacityTrigger:
          availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.AVAILABLE
            ? MATCHMAKING_TRIGGER_TYPE.NONE
            : availabilityState.triggerType,
        normalLoadFailureRateCompliant:
          failureRatePercent <= MATCHMAKING_POLICY.normalLoadFailureRateLimitPercent,
        normalLoadFailureRateLimitPercent: MATCHMAKING_POLICY.normalLoadFailureRateLimitPercent,
        normalLoadFailureRatePercent: failureRatePercent,
        p95AssignmentLatencySeconds: percentile(matchedLatencySeconds, 95),
        p95QueueWaitSeconds: percentile(queueWaits, 95),
        queueDepth: queuedRequests.length,
        throttleRatePerMinute: throttleCount
      };
    },
    getRequest,
    getRequestResponse(requestId) {
      const request = getRequest(requestId);
      return request ? createRequestSnapshot(request) : null;
    },
    getRetryEventStream(playerId) {
      return (eventsByPlayerId.get(playerId) ?? []).map(clone);
    },
    listDuplicateResolutionRecords() {
      return duplicateResolutionRecords.map(clone);
    },
    listRequests() {
      closeMissedRetryWindows();
      closeMissedReconnectWindows();
      expireDueQueuedRequests();
      return [...requestsById.values()].map(clone);
    },
    processQueue,
    recordUtilization(utilizationPercent) {
      const sample = Number(utilizationPercent);
      availabilityState.entryWindowSamples = [
        ...availabilityState.entryWindowSamples,
        sample
      ].slice(-MATCHMAKING_POLICY.capacityEntryConsecutiveWindows);
      availabilityState.exitWindowSamples = [
        ...availabilityState.exitWindowSamples,
        sample
      ].slice(-MATCHMAKING_POLICY.capacityExitConsecutiveWindows);

      const shouldEnter =
        availabilityState.entryWindowSamples.length ===
          MATCHMAKING_POLICY.capacityEntryConsecutiveWindows &&
        availabilityState.entryWindowSamples.every(
          (value) => value >= MATCHMAKING_POLICY.capacityEntryUtilizationPercent
        );
      const shouldExit =
        availabilityState.exitWindowSamples.length ===
          MATCHMAKING_POLICY.capacityExitConsecutiveWindows &&
        availabilityState.exitWindowSamples.every(
          (value) => value < MATCHMAKING_POLICY.capacityExitUtilizationPercent
        );

      if (
        availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.AVAILABLE &&
        shouldEnter
      ) {
        availabilityState = {
          ...availabilityState,
          enteredAt: nowIso(),
          mode: MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED,
          triggerType: MATCHMAKING_TRIGGER_TYPE.UTILIZATION_THRESHOLD
        };
      } else if (
        availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED &&
        shouldExit
      ) {
        availabilityState = {
          ...availabilityState,
          enteredAt: nowIso(),
          mode: MATCHMAKING_AVAILABILITY_MODE.AVAILABLE,
          triggerType: MATCHMAKING_TRIGGER_TYPE.NONE
        };
      }

      return clone(availabilityState);
    },
    reconnectRequest(requestId) {
      const request = requestsById.get(requestId);
      if (!request) {
        return null;
      }

      if (!request.reconnectDeadlineAt) {
        return clone(request);
      }

      if (new Date(nowIso()).getTime() > new Date(request.reconnectDeadlineAt).getTime()) {
        markTerminal(request, MATCHMAKING_STATUS.CLOSED_NO_RETRY, {
          failureReason: MATCHMAKING_FAILURE_REASON.DISCONNECT_TIMEOUT
        });
      } else {
        request.disconnectedAt = null;
        request.reconnectDeadlineAt = null;
      }

      return clone(request);
    },
    retryRequest({ requestId, session }) {
      closeMissedRetryWindows();
      const existing = requestsById.get(requestId);
      if (!existing) {
        return {
          status: 404,
          body: {
            errorCode: 'MATCHMAKING_REQUEST_NOT_FOUND',
            message: 'The matchmaking request could not be found.'
          }
        };
      }

      if (existing.sessionKey !== session.sessionKey) {
        return {
          status: 403,
          body: {
            errorCode: 'MATCHMAKING_FORBIDDEN',
            message: 'You can only retry your own matchmaking request.'
          }
        };
      }

      if (
        existing.status === MATCHMAKING_STATUS.CLOSED_NO_RETRY ||
        existing.failureReason === MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED
      ) {
        return {
          status: 410,
          body: {
            message: 'Previous request closed; submit a new matchmaking request.',
            reason: MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED,
            requestId: existing.requestId,
            status: MATCHMAKING_STATUS.CLOSED_NO_RETRY
          }
        };
      }

      if (
        existing.status !== MATCHMAKING_STATUS.FAILED ||
        existing.failureReason !== MATCHMAKING_FAILURE_REASON.MATCHMAKING_TEMPORARILY_UNAVAILABLE ||
        existing.eligibilityState !== MATCHMAKING_ELIGIBILITY_STATE.ELIGIBLE_FOR_RETRY
      ) {
        return {
          status: 409,
          body: {
            errorCode: 'MATCHMAKING_RETRY_INELIGIBLE',
            message: 'This request is not eligible for retry.'
          }
        };
      }

      existing.failureReason = null;
      existing.recoveryRetryDeadlineAt = null;
      existing.terminalizedAt = null;
      existing.status = MATCHMAKING_STATUS.QUEUED;
      existing.expiryAt = new Date(
        clock.now().getTime() + MATCHMAKING_POLICY.queueExpirySeconds * 1000
      ).toISOString();
      existing.eligibilityState = MATCHMAKING_ELIGIBILITY_STATE.INELIGIBLE_TERMINAL;
      requestIdsBySessionKey.set(existing.sessionKey, existing.requestId);
      queueOrder.push(existing.requestId);
      updateQueuePositions();
      processQueue();

      return {
        status: 202,
        body: {
          message: 'Retry accepted.',
          requestId: existing.requestId,
          status: existing.status
        }
      };
    },
    setAvailabilityMode(mode, triggerType = MATCHMAKING_TRIGGER_TYPE.MANUAL_OVERRIDE) {
      availabilityState = {
        ...availabilityState,
        enteredAt: nowIso(),
        mode,
        triggerType:
          mode === MATCHMAKING_AVAILABILITY_MODE.AVAILABLE
            ? MATCHMAKING_TRIGGER_TYPE.NONE
            : triggerType
      };

      if (mode === MATCHMAKING_AVAILABILITY_MODE.AVAILABLE) {
        for (const request of requestsById.values()) {
          if (
            request.status === MATCHMAKING_STATUS.FAILED &&
            request.failureReason === MATCHMAKING_FAILURE_REASON.MATCHMAKING_TEMPORARILY_UNAVAILABLE &&
            request.eligibilityState === MATCHMAKING_ELIGIBILITY_STATE.ELIGIBLE_FOR_RETRY
          ) {
            storeEvent(request.playerId, MATCHMAKING_EVENT_TYPE.RETRY_PROMPT, {
              message: 'Matchmaking is available again. Retry matchmaking to resume.',
              occurredAt: nowIso(),
              priorRequestEligibility: MATCHMAKING_ELIGIBILITY_STATE.ELIGIBLE_FOR_RETRY,
              requestId: request.requestId,
              requiredAction: 'retry_matchmaking',
              serviceRestored: true
            });
          }
        }
      }

      return clone(availabilityState);
    },
    submitRequest(session) {
      closeMissedRetryWindows();
      closeMissedReconnectWindows();
      expireDueQueuedRequests();
      maybeAutoEnterCapacityMode();

      const activeRequestId = requestIdsBySessionKey.get(session.sessionKey);
      if (activeRequestId) {
        return {
          duplicated: true,
          request: reflectDuplicate(requestsById.get(activeRequestId)),
          status: 200
        };
      }

      const latestRequest = latestRequestIdBySessionKey.get(session.sessionKey)
        ? requestsById.get(latestRequestIdBySessionKey.get(session.sessionKey))
        : null;

      if (shouldReflectRecentTerminal(latestRequest)) {
        return {
          duplicated: true,
          request: reflectDuplicate(latestRequest),
          status: 200
        };
      }

      if (availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE) {
        const failedRequest = createUnavailableFailureRequest(session);
        return {
          duplicated: false,
          request: clone(failedRequest),
          status: 503
        };
      }

      if (
        availabilityState.mode === MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED &&
        listQueuedRequestIds().length >= Number(testControls.matchmakingThrottleThreshold ?? 4)
      ) {
        throttleCount += 1;
        return {
          duplicated: false,
          throttled: true,
          status: 503,
          body: {
            reason: MATCHMAKING_FAILURE_REASON.THROTTLED_HIGH_DEMAND,
            retryAfterSeconds: MATCHMAKING_POLICY.throttleRetryAfterSeconds,
            status: MATCHMAKING_STATUS.THROTTLED
          }
        };
      }

      const request = createQueuedRequest(session);
      processQueue();
      return {
        duplicated: false,
        request: clone(requestsById.get(request.requestId)),
        status: request.status === MATCHMAKING_STATUS.MATCHED ? 201 : 202
      };
    }
  };
}
