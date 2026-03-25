/* Purpose: Cover UC-41 concurrent matchmaking controller, access-control, policy, and retry edge branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMockRequest,
  createMockResponse
} from '../helpers/mock-http.js';
import { createRequestController } from '../../src/modules/matchmaking/controllers/requestController.js';
import { createRetryController } from '../../src/modules/matchmaking/controllers/retryController.js';
import { createMatchmakingAccessControl } from '../../src/modules/matchmaking/middleware/matchmakingAccessControl.js';
import {
  createConcurrentMatchmakingService
} from '../../src/modules/matchmaking/services/concurrentMatchmakingService.js';
import {
  MATCHMAKING_EVENT_TYPE,
  MATCHMAKING_FAILURE_REASON,
  isTerminalMatchmakingStatus,
  MATCHMAKING_AVAILABILITY_MODE,
  MATCHMAKING_POLICY,
  MATCHMAKING_STATUS,
  MATCHMAKING_TRIGGER_TYPE
} from '../../src/modules/matchmaking/policy/matchmakingPolicy.js';
import { ROLES } from '../../src/security/roles.js';

function createMutableClock(iso = '2026-03-25T18:00:00.000Z') {
  let current = new Date(iso);
  return {
    advanceByMilliseconds(milliseconds) {
      current = new Date(current.getTime() + milliseconds);
    },
    now() {
      return new Date(current);
    }
  };
}

test('request controller covers admin, forbidden, not-found, throttled, matched, and queued branches', () => {
  const session = {
    playerId: 'account:player-1',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-1',
    sessionKey: 'registered:session-1'
  };
  const adminSession = {
    playerId: 'account:admin-1',
    role: ROLES.ADMIN,
    sessionId: 'admin-session-1',
    sessionKey: 'registered:admin-session-1'
  };
  const payload = {
    requestId: 'request-1',
    status: MATCHMAKING_STATUS.QUEUED
  };
  const ownedRequest = {
    requestId: 'request-1',
    sessionKey: 'registered:session-2'
  };
  let resolvePlayerSession = () => null;
  let requireAdmin = () => null;
  let requestResponse = payload;
  let requestRecord = ownedRequest;
  let submitOutcome = null;

  const controller = createRequestController({
    concurrentMatchmakingService: {
      getRequest(requestId) {
        assert.equal(requestId, 'request-1');
        return requestRecord;
      },
      getRequestResponse(requestId) {
        assert.equal(requestId, 'request-1');
        return requestResponse;
      },
      submitRequest(receivedSession) {
        assert.deepEqual(receivedSession, session);
        return submitOutcome;
      }
    },
    matchmakingAccessControl: {
      requireAdmin(request) {
        return requireAdmin(request);
      },
      resolvePlayerSession(request) {
        return resolvePlayerSession(request);
      }
    }
  });

  const forbiddenGetRequest = createMockRequest();
  forbiddenGetRequest.params = { requestId: 'request-1' };
  const forbiddenGetResponse = createMockResponse();
  controller.getRequestStatus(forbiddenGetRequest, forbiddenGetResponse);
  assert.equal(forbiddenGetResponse.statusCode, 403);
  assert.equal(forbiddenGetResponse._getJSONData().errorCode, 'MATCHMAKING_FORBIDDEN');

  requireAdmin = () => adminSession;
  requestResponse = null;
  const notFoundRequest = createMockRequest({
    headers: {
      'x-session-id': adminSession.sessionId
    }
  });
  notFoundRequest.params = { requestId: 'request-1' };
  const notFoundResponse = createMockResponse();
  controller.getRequestStatus(notFoundRequest, notFoundResponse);
  assert.equal(notFoundResponse.statusCode, 404);
  assert.equal(notFoundResponse._getJSONData().errorCode, 'MATCHMAKING_REQUEST_NOT_FOUND');

  resolvePlayerSession = () => session;
  requireAdmin = () => null;
  requestResponse = payload;
  requestRecord = ownedRequest;
  const foreignReadRequest = createMockRequest({
    headers: {
      'x-session-id': session.sessionId
    }
  });
  foreignReadRequest.params = { requestId: 'request-1' };
  const foreignReadResponse = createMockResponse();
  controller.getRequestStatus(foreignReadRequest, foreignReadResponse);
  assert.equal(foreignReadResponse.statusCode, 403);
  assert.equal(foreignReadResponse._getJSONData().errorCode, 'MATCHMAKING_FORBIDDEN');

  requireAdmin = () => adminSession;
  const adminReadRequest = createMockRequest({
    headers: {
      'x-session-id': adminSession.sessionId
    }
  });
  adminReadRequest.params = { requestId: 'request-1' };
  const adminReadResponse = createMockResponse();
  controller.getRequestStatus(adminReadRequest, adminReadResponse);
  assert.equal(adminReadResponse.statusCode, 200);
  assert.deepEqual(adminReadResponse._getJSONData(), payload);

  resolvePlayerSession = () => null;
  requireAdmin = () => null;
  const forbiddenPostRequest = createMockRequest({
    method: 'POST'
  });
  const forbiddenPostResponse = createMockResponse();
  controller.postRequest(forbiddenPostRequest, forbiddenPostResponse);
  assert.equal(forbiddenPostResponse.statusCode, 403);
  assert.equal(forbiddenPostResponse._getJSONData().errorCode, 'MATCHMAKING_FORBIDDEN');

  resolvePlayerSession = () => session;
  submitOutcome = {
    throttled: true,
    status: 503,
    body: {
      reason: 'high_demand_throttled',
      retryAfterSeconds: 30,
      status: 'throttled'
    }
  };
  const throttledPostRequest = createMockRequest({
    method: 'POST'
  });
  const throttledPostResponse = createMockResponse();
  controller.postRequest(throttledPostRequest, throttledPostResponse);
  assert.equal(throttledPostResponse.statusCode, 503);
  assert.deepEqual(throttledPostResponse._getJSONData(), submitOutcome.body);

  submitOutcome = {
    status: 201,
    request: {
      matchId: 'match-1',
      requestId: 'request-matched',
      status: MATCHMAKING_STATUS.MATCHED,
      terminalizedAt: '2026-03-25T18:00:05.000Z'
    }
  };
  const matchedPostResponse = createMockResponse();
  controller.postRequest(
    createMockRequest({
      method: 'POST'
    }),
    matchedPostResponse
  );
  assert.equal(matchedPostResponse.statusCode, 201);
  assert.deepEqual(matchedPostResponse._getJSONData(), {
    assignedAt: '2026-03-25T18:00:05.000Z',
    matchId: 'match-1',
    requestId: 'request-matched',
    status: 'matched'
  });

  submitOutcome = {
    status: 202,
    request: {
      queuePosition: 2,
      requestId: 'request-queued',
      status: MATCHMAKING_STATUS.QUEUED,
      submittedAt: '2026-03-25T18:00:10.000Z'
    }
  };
  const queuedPostResponse = createMockResponse();
  controller.postRequest(
    createMockRequest({
      method: 'POST'
    }),
    queuedPostResponse
  );
  assert.equal(queuedPostResponse.statusCode, 202);
  assert.deepEqual(queuedPostResponse._getJSONData(), {
    maxQueueWaitSeconds: 300,
    message: 'High demand detected. You have been queued.',
    queuePolicy: 'fifo',
    queuedAt: '2026-03-25T18:00:10.000Z',
    requestId: 'request-queued',
    status: 'queued'
  });
});

test('retry controller covers missing-session and delegated retry outcomes', () => {
  const session = {
    playerId: 'account:player-1',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-1',
    sessionKey: 'registered:session-1'
  };
  let resolvedSession = null;
  const controller = createRetryController({
    concurrentMatchmakingService: {
      retryRequest({ requestId, session: receivedSession }) {
        assert.equal(requestId, 'request-1');
        assert.deepEqual(receivedSession, session);
        return {
          status: 409,
          body: {
            errorCode: 'MATCHMAKING_RETRY_INELIGIBLE',
            message: 'This request is not eligible for retry.'
          }
        };
      }
    },
    matchmakingAccessControl: {
      resolvePlayerSession() {
        return resolvedSession;
      }
    }
  });

  const forbiddenRequest = createMockRequest({
    method: 'POST'
  });
  forbiddenRequest.params = { requestId: 'request-1' };
  const forbiddenResponse = createMockResponse();
  controller.postRetry(forbiddenRequest, forbiddenResponse);
  assert.equal(forbiddenResponse.statusCode, 403);
  assert.equal(forbiddenResponse._getJSONData().errorCode, 'MATCHMAKING_FORBIDDEN');

  resolvedSession = session;
  const retryRequest = createMockRequest({
    method: 'POST'
  });
  retryRequest.params = { requestId: 'request-1' };
  const retryResponse = createMockResponse();
  controller.postRetry(retryRequest, retryResponse);
  assert.equal(retryResponse.statusCode, 409);
  assert.equal(retryResponse._getJSONData().errorCode, 'MATCHMAKING_RETRY_INELIGIBLE');
});

test('matchmaking access control covers terminated guests, guest fallback, and admin resolution', () => {
  const accessControl = createMatchmakingAccessControl({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'admin-session') {
          return {
            accountId: 'admin-account',
            role: ROLES.ADMIN,
            sessionId,
            status: 'active'
          };
        }

        if (sessionId === 'inactive-session') {
          return {
            accountId: 'inactive-account',
            role: ROLES.REGISTERED_USER,
            sessionId,
            status: 'revoked'
          };
        }

        return null;
      }
    },
    guestSessionModel: {
      findById(guestSessionId) {
        if (guestSessionId === 'guest-active') {
          return {
            guestSessionId,
            status: 'active'
          };
        }

        if (guestSessionId === 'guest-terminated') {
          return {
            guestSessionId,
            status: 'terminated'
          };
        }

        return null;
      }
    }
  });

  const adminRequest = createMockRequest({
    headers: {
      'x-session-id': ' admin-session '
    },
    method: 'POST'
  });
  adminRequest.body = {
    requestedMode: 'ranked'
  };
  const adminSession = accessControl.requireAdmin(adminRequest);
  assert.equal(adminSession.role, ROLES.ADMIN);
  assert.equal(adminSession.requestedMode, 'ranked');

  const guestFallbackSession = accessControl.resolvePlayerSession(
    createMockRequest({
      headers: {
        'x-guest-session-id': 'guest-active',
        'x-session-id': 'inactive-session'
      }
    })
  );
  assert.deepEqual(guestFallbackSession, {
    playerId: 'guest:guest-active',
    requestedMode: 'head_to_head',
    role: ROLES.GUEST_USER,
    sessionId: 'guest-active',
    sessionKey: 'guest:guest-active'
  });

  assert.equal(
    accessControl.resolvePlayerSession(
      createMockRequest({
        headers: {
          'x-guest-session-id': 'guest-terminated'
        }
      })
    ),
    null
  );

  assert.equal(
    accessControl.resolvePlayerSession(
      createMockRequest({
        headers: {
          'x-guest-session-id': 'guest-missing'
        }
      })
    ),
    null
  );

  assert.equal(accessControl.resolvePlayerSession(createMockRequest()), null);

  assert.equal(
    accessControl.requireAdmin(
      createMockRequest({
        headers: {
          'x-session-id': 'inactive-session'
        }
      })
    ),
    null
  );

  const guestRankedRequest = createMockRequest({
    headers: {
      'x-guest-session-id': 'guest-active'
    }
  });
  guestRankedRequest.body = {
    requestedMode: 'ranked'
  };

  assert.deepEqual(
    accessControl.resolvePlayerSession(guestRankedRequest),
    {
      playerId: 'guest:guest-active',
      requestedMode: 'ranked',
      role: ROLES.GUEST_USER,
      sessionId: 'guest-active',
      sessionKey: 'guest:guest-active'
    }
  );
});

test('matchmaking policy treats closed-no-retry as terminal', () => {
  assert.equal(isTerminalMatchmakingStatus(MATCHMAKING_STATUS.CLOSED_NO_RETRY), true);
  assert.equal(isTerminalMatchmakingStatus(MATCHMAKING_STATUS.QUEUED), false);
});

test('concurrent matchmaking service covers retry ownership and ineligible retry branches', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const ownerSession = {
    playerId: 'account:owner',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-owner',
    sessionKey: 'registered:session-owner'
  };
  const otherSession = {
    playerId: 'account:other',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-other',
    sessionKey: 'registered:session-other'
  };

  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE);
  const failedOutcome = service.submitRequest(ownerSession);

  const forbiddenRetry = service.retryRequest({
    requestId: failedOutcome.request.requestId,
    session: otherSession
  });
  assert.deepEqual(forbiddenRetry, {
    body: {
      errorCode: 'MATCHMAKING_FORBIDDEN',
      message: 'You can only retry your own matchmaking request.'
    },
    status: 403
  });

  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.AVAILABLE);
  clock.advanceByMilliseconds(5000);
  const queuedOutcome = service.submitRequest(otherSession);

  const ineligibleRetry = service.retryRequest({
    requestId: queuedOutcome.request.requestId,
    session: otherSession
  });
  assert.deepEqual(ineligibleRetry, {
    body: {
      errorCode: 'MATCHMAKING_RETRY_INELIGIBLE',
      message: 'This request is not eligible for retry.'
    },
    status: 409
  });
});

test('concurrent matchmaking service covers reconnect passthrough and missing retry branches', () => {
  const service = createConcurrentMatchmakingService();
  const session = {
    playerId: 'account:player-1',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-1',
    sessionKey: 'registered:session-1'
  };

  const queuedOutcome = service.submitRequest(session);
  const reconnectResult = service.reconnectRequest(queuedOutcome.request.requestId);
  assert.equal(reconnectResult.requestId, queuedOutcome.request.requestId);
  assert.equal(reconnectResult.reconnectDeadlineAt, null);

  const missingRetry = service.retryRequest({
    requestId: 'missing-request',
    session
  });
  assert.deepEqual(missingRetry, {
    body: {
      errorCode: 'MATCHMAKING_REQUEST_NOT_FOUND',
      message: 'The matchmaking request could not be found.'
    },
    status: 404
  });

  assert.equal(service.reconnectRequest('missing-request'), null);
  assert.equal(service.disconnectRequest('missing-request'), null);
});

test('concurrent matchmaking service covers closeActiveMatch invocation and inactive disconnects', () => {
  const service = createConcurrentMatchmakingService();
  const leftSession = {
    playerId: 'account:matched-left',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-matched-left',
    sessionKey: 'registered:session-matched-left'
  };
  const rightSession = {
    playerId: 'account:matched-right',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-matched-right',
    sessionKey: 'registered:session-matched-right'
  };

  const matchedLeftOutcome = service.submitRequest(leftSession);
  const matchedRightOutcome = service.submitRequest(rightSession);

  assert.equal(matchedLeftOutcome.request.status, MATCHMAKING_STATUS.QUEUED);
  assert.equal(matchedRightOutcome.request.status, MATCHMAKING_STATUS.MATCHED);
  assert.equal(
    service.getRequest(matchedLeftOutcome.request.requestId).status,
    MATCHMAKING_STATUS.MATCHED
  );
  assert.equal(service.disconnectRequest(matchedLeftOutcome.request.requestId), null);
  assert.equal(service.getRequest(matchedLeftOutcome.request.requestId).status, MATCHMAKING_STATUS.MATCHED);

  service.closeActiveMatch(matchedLeftOutcome.request.matchId);
});

test('concurrent matchmaking service closes missed reconnect windows during request reads', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const session = {
    playerId: 'account:disconnect-timeout',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-disconnect-timeout',
    sessionKey: 'registered:session-disconnect-timeout'
  };

  const queuedOutcome = service.submitRequest(session);
  const disconnected = service.disconnectRequest(queuedOutcome.request.requestId);
  assert.equal(typeof disconnected.reconnectDeadlineAt, 'string');

  clock.advanceByMilliseconds((MATCHMAKING_POLICY.reconnectWindowSeconds + 1) * 1000);
  const closedRequest = service.getRequest(queuedOutcome.request.requestId);
  assert.equal(closedRequest.status, MATCHMAKING_STATUS.CLOSED_NO_RETRY);
  assert.equal(closedRequest.failureReason, MATCHMAKING_FAILURE_REASON.DISCONNECT_TIMEOUT);
});

test('concurrent matchmaking service reports zero measurable failure rate before tracked samples exist', () => {
  const service = createConcurrentMatchmakingService();

  assert.deepEqual(service.getOperationalSummary(), {
    availabilityMode: MATCHMAKING_AVAILABILITY_MODE.AVAILABLE,
    capacityTrigger: 'none',
    normalLoadFailureRateCompliant: true,
    normalLoadFailureRateLimitPercent: MATCHMAKING_POLICY.normalLoadFailureRateLimitPercent,
    normalLoadFailureRatePercent: 0,
    p95AssignmentLatencySeconds: 0,
    p95QueueWaitSeconds: 0,
    queueDepth: 0,
    throttleRatePerMinute: 0
  });
});

test('concurrent matchmaking service auto-enters capacity mode when request volume reaches the policy ceiling', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });

  for (let index = 0; index < MATCHMAKING_POLICY.maxSimultaneousRequests; index += 1) {
    service.submitRequest({
      playerId: `account:capacity-${index}`,
      requestedMode: 'head_to_head',
      role: ROLES.REGISTERED_USER,
      sessionId: `session-capacity-${index}`,
      sessionKey: `registered:session-capacity-${index}`
    });
  }

  assert.equal(
    service.getAvailabilityState().mode,
    MATCHMAKING_AVAILABILITY_MODE.AVAILABLE
  );

  const thresholdOutcome = service.submitRequest({
    playerId: 'account:capacity-threshold',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-capacity-threshold',
    sessionKey: 'registered:session-capacity-threshold'
  });

  assert.equal(thresholdOutcome.status, 202);
  assert.equal(
    service.getAvailabilityState().mode,
    MATCHMAKING_AVAILABILITY_MODE.CAPACITY_CONTROLLED
  );
});

test('concurrent matchmaking service expires overdue queued requests during reads', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const session = {
    playerId: 'account:expiry-player',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-expiry-player',
    sessionKey: 'registered:session-expiry-player'
  };

  const queuedOutcome = service.submitRequest(session);
  assert.equal(queuedOutcome.status, 202);

  clock.advanceByMilliseconds((MATCHMAKING_POLICY.queueExpirySeconds + 1) * 1000);
  const expiredRequest = service.getRequest(queuedOutcome.request.requestId);

  assert.equal(expiredRequest.status, MATCHMAKING_STATUS.EXPIRED);
  assert.equal(expiredRequest.failureReason, MATCHMAKING_FAILURE_REASON.CAPACITY_EXPIRED);
});

test('concurrent matchmaking service skips queue processing while unavailable', () => {
  const service = createConcurrentMatchmakingService();
  const session = {
    playerId: 'account:paused-queue-player',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-paused-queue-player',
    sessionKey: 'registered:session-paused-queue-player'
  };

  const queuedOutcome = service.submitRequest(session);
  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE);
  service.processQueue();

  assert.equal(
    service.getRequest(queuedOutcome.request.requestId).status,
    MATCHMAKING_STATUS.QUEUED
  );
});

test('concurrent matchmaking service exposes null snapshots, empty retry streams, and non-available summary triggers', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const session = {
    playerId: 'account:summary-player',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-summary-player',
    sessionKey: 'registered:session-summary-player'
  };

  assert.equal(service.getRequest('missing-request'), null);
  assert.equal(service.getRequestResponse('missing-request'), null);
  assert.deepEqual(service.getRetryEventStream('account:no-events'), []);

  const queuedOutcome = service.submitRequest(session);
  clock.advanceByMilliseconds((MATCHMAKING_POLICY.queueExpirySeconds + 1) * 1000);
  service.getRequest(queuedOutcome.request.requestId);
  service.setAvailabilityMode(
    MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE,
    MATCHMAKING_TRIGGER_TYPE.SERVICE_OUTAGE
  );

  assert.deepEqual(
    {
      capacityTrigger: service.getOperationalSummary().capacityTrigger,
      normalLoadFailureRateCompliant: service.getOperationalSummary().normalLoadFailureRateCompliant
    },
    {
      capacityTrigger: MATCHMAKING_TRIGGER_TYPE.SERVICE_OUTAGE,
      normalLoadFailureRateCompliant: false
    }
  );
});

test('concurrent matchmaking service covers duplicate reflection records and snapshots', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const queuedSession = {
    playerId: 'account:queued-player',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'queued-session',
    sessionKey: 'registered:queued-session'
  };
  const outageSession = {
    playerId: 'account:outage-player',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'outage-session',
    sessionKey: 'registered:outage-session'
  };

  const firstQueued = service.submitRequest(queuedSession);
  const duplicatedQueued = service.submitRequest(queuedSession);
  assert.equal(duplicatedQueued.duplicated, true);
  assert.equal(duplicatedQueued.request.requestId, firstQueued.request.requestId);

  const queuedSnapshot = service.getRequestResponse(firstQueued.request.requestId);
  assert.deepEqual(queuedSnapshot, {
    eligibleForRetry: false,
    expiresAt: firstQueued.request.expiryAt,
    failureReason: null,
    matchId: null,
    queuePosition: 1,
    requestId: firstQueued.request.requestId,
    retryDeadlineAt: null,
    status: MATCHMAKING_STATUS.QUEUED
  });

  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE);
  const failed = service.submitRequest(outageSession);
  const duplicatedFailed = service.submitRequest(outageSession);
  assert.equal(duplicatedFailed.duplicated, true);
  assert.equal(duplicatedFailed.request.requestId, failed.request.requestId);
  assert.equal(duplicatedFailed.request.status, MATCHMAKING_STATUS.FAILED);

  assert.deepEqual(
    service.listDuplicateResolutionRecords().map((record) => ({
      incomingRequestFingerprint: record.incomingRequestFingerprint,
      resolutionType: record.resolutionType,
      resolvedToRequestId: record.resolvedToRequestId
    })),
    [
      {
        incomingRequestFingerprint: queuedSession.sessionKey,
        resolutionType: 'active_idempotent',
        resolvedToRequestId: firstQueued.request.requestId
      },
      {
        incomingRequestFingerprint: outageSession.sessionKey,
        resolutionType: 'terminal_reflection',
        resolvedToRequestId: failed.request.requestId
      }
    ]
  );
});

test('concurrent matchmaking service closes missed retry windows and emits retry recovery events', () => {
  const clock = createMutableClock();
  const service = createConcurrentMatchmakingService({
    clock
  });
  const session = {
    playerId: 'account:player-retry',
    requestedMode: 'head_to_head',
    role: ROLES.REGISTERED_USER,
    sessionId: 'session-retry',
    sessionKey: 'registered:session-retry'
  };

  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.UNAVAILABLE);
  const failedOutcome = service.submitRequest(session);
  assert.equal(failedOutcome.status, 503);

  service.setAvailabilityMode(MATCHMAKING_AVAILABILITY_MODE.AVAILABLE);
  assert.deepEqual(
    service.getRetryEventStream(session.playerId).map((event) => event.eventType),
    [MATCHMAKING_EVENT_TYPE.RETRY_PROMPT]
  );

  clock.advanceByMilliseconds((MATCHMAKING_POLICY.retryWindowSeconds + 1) * 1000);
  const listedRequests = service.listRequests();
  assert.equal(listedRequests.length, 1);
  assert.equal(listedRequests[0].status, MATCHMAKING_STATUS.CLOSED_NO_RETRY);
  assert.equal(listedRequests[0].failureReason, MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED);

  const closedSnapshot = service.getRequestResponse(failedOutcome.request.requestId);
  assert.deepEqual(closedSnapshot, {
    eligibleForRetry: false,
    expiresAt: null,
    failureReason: MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED,
    matchId: null,
    queuePosition: null,
    requestId: failedOutcome.request.requestId,
    retryDeadlineAt: failedOutcome.request.recoveryRetryDeadlineAt,
    status: MATCHMAKING_STATUS.CLOSED_NO_RETRY
  });

  assert.deepEqual(
    service.getRetryEventStream(session.playerId).map((event) => event.eventType),
    [MATCHMAKING_EVENT_TYPE.RETRY_PROMPT, MATCHMAKING_EVENT_TYPE.RETRY_WINDOW_CLOSED]
  );

  assert.deepEqual(service.retryRequest({
    requestId: failedOutcome.request.requestId,
    session
  }), {
    body: {
      message: 'Previous request closed; submit a new matchmaking request.',
      reason: MATCHMAKING_FAILURE_REASON.RETRY_WINDOW_MISSED,
      requestId: failedOutcome.request.requestId,
      status: MATCHMAKING_STATUS.CLOSED_NO_RETRY
    },
    status: 410
  });
});
