/* Purpose: Close UC-28 backend coverage gaps for ranked queue services, policy guards, and status mapping branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createMockRequest,
  createMockResponse
} from '../helpers/mock-http.js';
import {
  createRankedMatchmakingController
} from '../../src/api/matchmaking/rankedMatchmakingController.js';
import {
  createRankedMatchmakingRouter
} from '../../src/api/matchmaking/rankedMatchmakingRoutes.js';
import {
  MATCH_ASSIGNMENT_FAILURE_REASON
} from '../../src/models/matchmaking/matchAssignmentAttemptModel.js';
import {
  createMatchmakingSearchPolicy,
  deriveBandLevelFromElapsedSeconds
} from '../../src/models/matchmaking/matchmakingSearchPolicyModel.js';
import {
  createMatchmakingNotification,
  mapNotificationTypeToEventType,
  mapNotificationTypeToMessageCode,
  MATCHMAKING_NOTIFICATION_TYPE
} from '../../src/models/matchmaking/matchmakingNotificationModel.js';
import {
  createMatchmakingOperationalEvent
} from '../../src/models/matchmaking/matchmakingOperationalEventModel.js';
import {
  createRankedMatchmakingRequest,
  RANKED_MATCHMAKING_RATING_STATUS,
  RANKED_MATCHMAKING_REQUEST_STATUS
} from '../../src/models/matchmaking/rankedMatchmakingRequestModel.js';
import {
  createRankedMatchmakingEventPublisher,
  createRankedMatchmakingStreamId
} from '../../src/realtime/matchmaking/rankedMatchmakingEventPublisher.js';
import {
  createRankedMatchmakingRepository
} from '../../src/repositories/matchmaking/rankedMatchmakingRepository.js';
import {
  createRankedMatchmakingQueueService
} from '../../src/services/matchmaking/rankedMatchmakingQueueService.js';
import {
  createRankedMatchmakingRecoveryService
} from '../../src/services/matchmaking/rankedMatchmakingRecoveryService.js';
import {
  createRankedMatchmakingRequestPolicy
} from '../../src/services/matchmaking/rankedMatchmakingRequestPolicy.js';
import {
  createRankedMatchmakingSelectionService
} from '../../src/services/matchmaking/rankedMatchmakingSelectionService.js';
import {
  createRankedMatchmakingStatusMapper
} from '../../src/services/matchmaking/rankedMatchmakingStatusMapper.js';
import {
  createRankedMatchmakingTelemetryService
} from '../../src/services/matchmaking/rankedMatchmakingTelemetryService.js';

function createClock(iso = '2026-03-22T00:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

test('queue service covers closeRequest and list helper branches', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });
  const rankedMatchmakingSelectionService = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository
  });
  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService,
    rankedMatchmakingTelemetryService
  });

  assert.equal(rankedMatchmakingQueueService.processRequest('missing-request'), null);

  assert.equal(
    rankedMatchmakingQueueService.closeRequest({
      requestId: 'missing-request'
    }),
    null
  );

  const firstQueueResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'account-close-active'
  });
  rankedMatchmakingRepository.updateRequest(firstQueueResult.request.requestId, (request) => ({
    ...request,
    searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT
  }));
  const reservedRequest = rankedMatchmakingQueueService.processRequest(
    firstQueueResult.request.requestId
  );
  assert.equal(
    reservedRequest.searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT
  );

  const closedRequest = rankedMatchmakingQueueService.closeRequest({
    requestId: firstQueueResult.request.requestId
  });
  assert.equal(closedRequest.searchState, RANKED_MATCHMAKING_REQUEST_STATUS.CLOSED);

  const secondQueueResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'account-close-matched'
  });
  rankedMatchmakingRepository.updateRequest(secondQueueResult.request.requestId, (request) => ({
    ...request,
    searchState: RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED
  }));

  const matchedRequest = rankedMatchmakingQueueService.closeRequest({
    requestId: secondQueueResult.request.requestId
  });
  assert.equal(matchedRequest.searchState, RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED);

  assert.equal(
    Array.isArray(
      rankedMatchmakingQueueService.listEventsForPlayer('account:account-close-active')
    ),
    true
  );
  assert.equal(rankedMatchmakingQueueService.listRequests().length >= 2, true);
});

test('queue service processSearchTick refreshes active requests and returns the latest request list', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });
  const rankedMatchmakingSelectionService = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository
  });
  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService,
    rankedMatchmakingTelemetryService
  });

  rankedMatchmakingQueueService.enterQueue({
    accountId: 'account-tick-1'
  });
  rankedMatchmakingQueueService.enterQueue({
    accountId: 'account-tick-2'
  });

  const refreshedRequests = rankedMatchmakingQueueService.processSearchTick();

  assert.equal(Array.isArray(refreshedRequests), true);
  assert.equal(refreshedRequests.length >= 2, true);
});

test('queue service processSearchTick returns the request list when no requests are active', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });
  const rankedMatchmakingSelectionService = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository
  });
  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService,
    rankedMatchmakingTelemetryService
  });

  assert.deepEqual(rankedMatchmakingQueueService.processSearchTick(), []);
});

test('queue service processSearchTick iterates active requests and re-evaluates selection', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });
  const rankedMatchmakingSelectionService = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository
  });

  let evaluateCallCount = 0;
  const originalEvaluate = rankedMatchmakingSelectionService.evaluate.bind(
    rankedMatchmakingSelectionService
  );
  rankedMatchmakingSelectionService.evaluate = (args) => {
    evaluateCallCount += 1;
    return originalEvaluate(args);
  };

  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService,
    rankedMatchmakingTelemetryService
  });

  rankedMatchmakingQueueService.enterQueue({
    accountId: 'account-tick-loop'
  });
  const callCountBeforeTick = evaluateCallCount;

  const requestsAfterTick = rankedMatchmakingQueueService.processSearchTick();

  assert.equal(Array.isArray(requestsAfterTick), true);
  assert.equal(requestsAfterTick.length, 1);
  assert.equal(evaluateCallCount > callCountBeforeTick, true);
});

test('queue service assignment resolution returns early when opponent is missing or terminal', () => {
  const missingOpponentRepository = createRankedMatchmakingRepository();
  const missingOpponentEventPublisher = createRankedMatchmakingEventPublisher();
  const missingOpponentTelemetry = createRankedMatchmakingTelemetryService();
  const missingOpponentRecovery = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher: missingOpponentEventPublisher,
    rankedMatchmakingRepository: missingOpponentRepository,
    rankedMatchmakingTelemetryService: missingOpponentTelemetry
  });

  const missingOpponentQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher: missingOpponentEventPublisher,
    rankedMatchmakingRecoveryService: missingOpponentRecovery,
    rankedMatchmakingRepository: missingOpponentRepository,
    rankedMatchmakingSelectionService: {
      evaluate({ candidateRequests, request }) {
        if (candidateRequests.length === 0) {
          return {
            candidateSet: {
              candidateCount: 0,
              eligibleOpponentCount: 0,
              requestId: request.requestId
            },
            selectedCandidateRequest: null
          };
        }

        return {
          candidateSet: {
            candidateCount: candidateRequests.length,
            eligibleOpponentCount: candidateRequests.length,
            requestId: request.requestId
          },
          selectedCandidateRequest: {
            playerId: 'account:missing-opponent',
            requestId: 'missing-request-id'
          }
        };
      }
    },
    rankedMatchmakingTelemetryService: missingOpponentTelemetry
  });

  missingOpponentQueueService.enterQueue({
    accountId: 'account-missing-opponent-1'
  });
  const missingOpponentResult = missingOpponentQueueService.enterQueue({
    accountId: 'account-missing-opponent-2'
  });
  assert.equal(
    missingOpponentResult.request.searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND
  );
  assert.equal(missingOpponentRepository.listAssignmentAttempts().length, 0);

  const terminalOpponentRepository = createRankedMatchmakingRepository();
  const terminalOpponentEventPublisher = createRankedMatchmakingEventPublisher();
  const terminalOpponentTelemetry = createRankedMatchmakingTelemetryService();
  const terminalOpponentRecovery = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher: terminalOpponentEventPublisher,
    rankedMatchmakingRepository: terminalOpponentRepository,
    rankedMatchmakingTelemetryService: terminalOpponentTelemetry
  });

  const terminalOpponentQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher: terminalOpponentEventPublisher,
    rankedMatchmakingRecoveryService: terminalOpponentRecovery,
    rankedMatchmakingRepository: terminalOpponentRepository,
    rankedMatchmakingSelectionService: {
      evaluate({ candidateRequests, request }) {
        if (candidateRequests.length === 0) {
          return {
            candidateSet: {
              candidateCount: 0,
              eligibleOpponentCount: 0,
              requestId: request.requestId
            },
            selectedCandidateRequest: null
          };
        }

        const selectedCandidateRequest = candidateRequests[0];
        terminalOpponentRepository.updateRequest(
          selectedCandidateRequest.requestId,
          (current) => ({
            ...current,
            searchState: RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT
          })
        );

        return {
          candidateSet: {
            candidateCount: candidateRequests.length,
            eligibleOpponentCount: candidateRequests.length,
            requestId: request.requestId
          },
          selectedCandidateRequest
        };
      }
    },
    rankedMatchmakingTelemetryService: terminalOpponentTelemetry
  });

  const firstTerminalResult = terminalOpponentQueueService.enterQueue({
    accountId: 'account-terminal-opponent-1'
  });
  const secondTerminalResult = terminalOpponentQueueService.enterQueue({
    accountId: 'account-terminal-opponent-2'
  });

  assert.equal(
    terminalOpponentRepository.getRequest(firstTerminalResult.request.requestId).searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT
  );
  assert.equal(
    secondTerminalResult.request.searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND
  );
  assert.equal(terminalOpponentRepository.listAssignmentAttempts().length, 0);
});

test('request policy rethrows non-ApiError failures and rejects non-owned requests', () => {
  const throwingPolicy = createRankedMatchmakingRequestPolicy({
    authenticatedSessionModel: {
      findById() {
        return null;
      }
    },
    guestSessionModel: {
      findById() {
        throw new Error('boom');
      }
    }
  });

  assert.throws(
    () =>
      throwingPolicy.evaluateRankedEntry({
        headers: {
          'x-guest-session-id': 'guest-session-1',
          'x-player-role': 'guest_user'
        }
      }),
    {
      message: 'boom'
    }
  );

  const ownedPolicy = createRankedMatchmakingRequestPolicy({
    authenticatedSessionModel: {
      findById() {
        return {
          accountId: 'account-owner',
          role: 'registered_user',
          sessionId: 'session-owner',
          status: 'active'
        };
      }
    },
    guestSessionModel: {
      findById() {
        return null;
      }
    }
  });

  const guestHeaderButRegisteredOutcome = ownedPolicy.evaluateRankedEntry({
    headers: {
      'x-player-role': 'guest_user',
      'x-session-id': 'session-owner'
    }
  });
  assert.equal(guestHeaderButRegisteredOutcome.allowed, true);
  assert.equal(guestHeaderButRegisteredOutcome.session.accountId, 'account-owner');

  assert.throws(
    () =>
      ownedPolicy.resolveOwnedRequestSession(
        {
          headers: {
            'x-session-id': 'session-owner'
          }
        },
        {
          playerId: 'account:another-player'
        }
      ),
    {
      message: /only read or close your own ranked queue request/i
    }
  );
});

test('notification and request/search model guards cover unsupported and required-field branches', () => {
  assert.throws(() => mapNotificationTypeToMessageCode('unsupported_notification_type'), {
    message: /unsupported notificationtype/i
  });
  assert.throws(() => mapNotificationTypeToEventType('unsupported_notification_type'), {
    message: /unsupported notificationtype/i
  });

  const notification = createMatchmakingNotification({
    notificationId: 'notification-coverage',
    notificationType: MATCHMAKING_NOTIFICATION_TYPE.SEARCHING,
    occurredAt: '2026-03-22T00:06:00.000Z',
    requestId: 'request-notification-coverage'
  });
  assert.equal(notification.messageCode, 'RANKED_QUEUE_SEARCHING');

  const nonExpandingPolicy = createMatchmakingSearchPolicy({
    activeBandLevel: 2,
    expansionEligible: false,
    policyId: 'policy-non-expanding',
    requestId: 'request-non-expanding'
  });
  assert.equal(deriveBandLevelFromElapsedSeconds(nonExpandingPolicy, 120), 2);

  assert.throws(
    () =>
      createRankedMatchmakingRequest({
        enteredQueueAt: '',
        playerId: 'account:request-missing-fields',
        ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
        requestId: 'request-missing-fields',
        timeoutAt: ''
      }),
    {
      message: /enteredqueueat and timeoutat are required/i
    }
  );
});

test('event publisher covers request replay, listener notification, and unsubscribe cleanup', () => {
  const publisher = createRankedMatchmakingEventPublisher();

  assert.equal(publisher.listEventsForRequest('missing-request').length, 0);
  assert.equal(publisher.listEventsForPlayer('missing-player').length, 0);
  assert.equal(
    createRankedMatchmakingStreamId({
      playerId: 'account:event-publisher'
    }),
    'account:event-publisher'
  );

  const listenerEvents = [];
  const unsubscribe = publisher.subscribe('account:event-publisher', (event) => {
    listenerEvents.push(event);
    event.payload.state = 'mutated-in-listener';
  });

  publisher.publish({
    eventType: 'ranked_queue_searching',
    payload: {
      state: 'searching'
    },
    playerId: 'account:event-publisher',
    requestId: 'request-event-publisher'
  });

  assert.equal(listenerEvents.length, 1);
  assert.equal(
    publisher.listEventsForPlayer('account:event-publisher')[0].payload.state,
    'searching'
  );
  assert.equal(publisher.listEventsForRequest('request-event-publisher').length, 1);

  unsubscribe();
  publisher.publish({
    eventType: 'ranked_queue_expanded',
    payload: {
      state: 'expanded'
    },
    playerId: 'account:event-publisher',
    requestId: 'request-event-publisher'
  });

  assert.equal(listenerEvents.length, 1);

  publisher.clear();
  assert.equal(publisher.listEventsForPlayer('account:event-publisher').length, 0);
  assert.equal(publisher.listEventsForRequest('request-event-publisher').length, 0);
});

test('repository update helpers return null for missing request and policy ids', () => {
  const repository = createRankedMatchmakingRepository();

  assert.equal(repository.updateRequest('missing-request-id', (request) => request), null);
  assert.equal(
    repository.updateSearchPolicy('missing-request-id', (policy) => policy),
    null
  );
});

test('queue service reads array overrides and set-or-array unavailable controls', () => {
  const overrideRepository = createRankedMatchmakingRepository();
  const overrideEventPublisher = createRankedMatchmakingEventPublisher();
  const overrideTelemetry = createRankedMatchmakingTelemetryService();
  const overrideRecovery = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher: overrideEventPublisher,
    rankedMatchmakingRepository: overrideRepository,
    rankedMatchmakingTelemetryService: overrideTelemetry
  });
  const overrideSelection = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository: overrideRepository
  });
  const overrideQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher: overrideEventPublisher,
    rankedMatchmakingRecoveryService: overrideRecovery,
    rankedMatchmakingRepository: overrideRepository,
    rankedMatchmakingSelectionService: overrideSelection,
    rankedMatchmakingTelemetryService: overrideTelemetry,
    testControls: {
      rankedMatchmakingRatingStatusByAccountId: [
        {
          key: 'account-array-override',
          value: RANKED_MATCHMAKING_RATING_STATUS.PROVISIONAL
        }
      ]
    }
  });

  const overrideResult = overrideQueueService.enterQueue({
    accountId: 'account-array-override'
  });
  assert.equal(
    overrideRepository.getRequest(overrideResult.request.requestId).ratingStatus,
    RANKED_MATCHMAKING_RATING_STATUS.PROVISIONAL
  );

  const setUnavailableRepository = createRankedMatchmakingRepository();
  const setUnavailableEventPublisher = createRankedMatchmakingEventPublisher();
  const setUnavailableTelemetry = createRankedMatchmakingTelemetryService();
  const setUnavailableRecovery = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher: setUnavailableEventPublisher,
    rankedMatchmakingRepository: setUnavailableRepository,
    rankedMatchmakingTelemetryService: setUnavailableTelemetry
  });
  const setUnavailableSelection = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository: setUnavailableRepository
  });
  const setUnavailableQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher: setUnavailableEventPublisher,
    rankedMatchmakingRecoveryService: setUnavailableRecovery,
    rankedMatchmakingRepository: setUnavailableRepository,
    rankedMatchmakingSelectionService: setUnavailableSelection,
    rankedMatchmakingTelemetryService: setUnavailableTelemetry,
    testControls: {
      rankedMatchmakingUnavailablePlayerIds: new Set(['account:set-unavailable'])
    }
  });

  setUnavailableQueueService.enterQueue({
    accountId: 'set-opponent'
  });
  const setUnavailableResult = setUnavailableQueueService.enterQueue({
    accountId: 'set-unavailable'
  });
  assert.equal(setUnavailableResult.request.searchState.includes('searching'), true);

  const arrayUnavailableRepository = createRankedMatchmakingRepository();
  const arrayUnavailableEventPublisher = createRankedMatchmakingEventPublisher();
  const arrayUnavailableTelemetry = createRankedMatchmakingTelemetryService();
  const arrayUnavailableRecovery = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher: arrayUnavailableEventPublisher,
    rankedMatchmakingRepository: arrayUnavailableRepository,
    rankedMatchmakingTelemetryService: arrayUnavailableTelemetry
  });
  const arrayUnavailableSelection = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository: arrayUnavailableRepository
  });
  const arrayUnavailableQueueService = createRankedMatchmakingQueueService({
    clock: createClock(),
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return {
          accountId,
          eloRating: 1200
        };
      }
    },
    rankedMatchmakingEventPublisher: arrayUnavailableEventPublisher,
    rankedMatchmakingRecoveryService: arrayUnavailableRecovery,
    rankedMatchmakingRepository: arrayUnavailableRepository,
    rankedMatchmakingSelectionService: arrayUnavailableSelection,
    rankedMatchmakingTelemetryService: arrayUnavailableTelemetry,
    testControls: {
      rankedMatchmakingUnavailablePlayerIds: ['account:array-unavailable']
    }
  });

  arrayUnavailableQueueService.enterQueue({
    accountId: 'array-opponent'
  });
  const arrayUnavailableResult = arrayUnavailableQueueService.enterQueue({
    accountId: 'array-unavailable'
  });
  assert.equal(arrayUnavailableResult.request.searchState.includes('searching'), true);
});

test('repository covers duplicate creation, nullish list fallbacks, and reservation helper branches', () => {
  const repository = createRankedMatchmakingRepository();

  const activeRequest = createRankedMatchmakingRequest({
    enteredQueueAt: '2026-03-22T00:00:00.000Z',
    playerId: 'account:active-player',
    ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
    ratingValue: 1200,
    requestId: 'repository-request-active',
    searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND,
    timeoutAt: '2026-03-22T00:05:00.000Z',
    waitProgressSeconds: 0
  });
  assert.equal(repository.createRequest(activeRequest).requestId, activeRequest.requestId);
  assert.equal(repository.createRequest(activeRequest), null);

  repository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:00:00.000Z',
      playerId: 'account:terminal-player',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1190,
      requestId: 'repository-request-terminal',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.MATCHED,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 10
    })
  );
  assert.equal(repository.findActiveRequestByPlayerId('account:terminal-player'), null);

  assert.equal(repository.getAssignmentAttempt('missing-attempt'), null);
  repository.createAssignmentAttempt({
    assignmentAttemptId: 'attempt-present',
    attemptState: 'created'
  });
  assert.equal(
    repository.getAssignmentAttempt('attempt-present').assignmentAttemptId,
    'attempt-present'
  );

  assert.equal(repository.getSearchPolicy('missing-policy'), null);
  repository.saveSearchPolicy(
    createMatchmakingSearchPolicy({
      policyId: 'policy-present',
      requestId: 'repository-request-active'
    })
  );
  assert.equal(
    repository.getSearchPolicy('repository-request-active').policyId,
    'policy-present'
  );

  repository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:00:00.000Z',
      playerId: 'account:other-active',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1210,
      requestId: 'repository-request-other',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 2
    })
  );
  const unfilteredRequests = repository.listActiveSearchRequests();
  assert.equal(unfilteredRequests.length >= 2, true);

  const filteredRequests = repository.listActiveSearchRequests({
    excludePlayerId: 'account:active-player'
  });
  assert.equal(
    filteredRequests.some((request) => request.playerId === 'account:active-player'),
    false
  );

  assert.deepEqual(repository.listNotifications('repository-request-active'), []);
  repository.recordNotification(
    createMatchmakingNotification({
      notificationId: 'notification-repository',
      notificationType: MATCHMAKING_NOTIFICATION_TYPE.SEARCHING,
      occurredAt: '2026-03-22T00:00:01.000Z',
      requestId: 'repository-request-active'
    })
  );
  assert.equal(repository.listNotifications('repository-request-active').length, 1);

  assert.deepEqual(repository.listOperationalEvents('repository-request-active'), []);
  repository.recordOperationalEvent(
    createMatchmakingOperationalEvent({
      eventId: 'event-repository',
      eventType: 'search_band_expanded',
      occurredAt: '2026-03-22T00:00:02.000Z',
      requestId: 'repository-request-active'
    })
  );
  assert.equal(repository.listOperationalEvents('repository-request-active').length, 1);

  assert.equal(repository.readLatestCandidateSet('repository-request-active'), null);
  repository.addCandidateSet({
    candidateCount: 1,
    eligibleOpponentCount: 1,
    requestId: 'repository-request-active'
  });
  assert.equal(
    repository.readLatestCandidateSet('repository-request-active').requestId,
    'repository-request-active'
  );

  repository.releaseReservedPlayers('missing-attempt');
  assert.equal(repository.isPlayerReserved('account:active-player'), false);
  assert.equal(
    repository.reservePlayers({
      assignmentAttemptId: 'attempt-present',
      playerIds: ['account:active-player']
    }),
    true
  );
  assert.equal(repository.isPlayerReserved('account:active-player'), true);
  repository.releaseReservedPlayers('attempt-present');
  assert.equal(repository.isPlayerReserved('account:active-player'), false);

  assert.equal(
    repository.updateAssignmentAttempt('missing-attempt', (attempt) => attempt),
    null
  );
});

test('queue service covers default clock and map or fallback rating-context branches', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });

  const rankedMatchmakingQueueService = createRankedMatchmakingQueueService({
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        if (
          accountId === 'array-no-match' ||
          accountId === 'established-with-override'
        ) {
          return {
            accountId,
            eloRating: 1450
          };
        }

        return null;
      }
    },
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRecoveryService,
    rankedMatchmakingRepository,
    rankedMatchmakingSelectionService: {
      evaluate({ request }) {
        return {
          candidateSet: {
            candidateCount: 0,
            eligibleOpponentCount: 0,
            requestId: request.requestId
          },
          selectedCandidateRequest: null
        };
      }
    },
    rankedMatchmakingTelemetryService,
    testControls: {
      rankedMatchmakingRatingStatusByAccountId: new Map([
        ['map-status', RANKED_MATCHMAKING_RATING_STATUS.PROVISIONAL],
        ['established-without-profile', RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED]
      ]),
      rankedMatchmakingRatingValueByAccountId: [
        {
          key: 'established-with-override',
          value: 1337
        }
      ]
    }
  });

  const mapStatusResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'map-status'
  });
  assert.equal(
    mapStatusResult.request.ratingStatus,
    RANKED_MATCHMAKING_RATING_STATUS.PROVISIONAL
  );
  assert.equal(
    Number.isNaN(Date.parse(mapStatusResult.request.enteredQueueAt)),
    false
  );

  const arrayNoMatchResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'array-no-match'
  });
  assert.equal(arrayNoMatchResult.request.ratingValue, 1450);

  const unratedResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'unrated-no-profile'
  });
  assert.equal(
    unratedResult.request.ratingStatus,
    RANKED_MATCHMAKING_RATING_STATUS.UNRATED
  );

  const overrideResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'established-with-override'
  });
  assert.equal(overrideResult.request.ratingValue, 1337);

  const establishedWithoutProfileResult = rankedMatchmakingQueueService.enterQueue({
    accountId: 'established-without-profile'
  });
  assert.equal(establishedWithoutProfileResult.request.ratingValue, 1000);
});

test('controller covers missing-request responses and forwards status or entry errors', () => {
  const closedRequestIds = [];
  const refreshedRequestIds = [];
  const rankedMatchmakingQueueService = {
    closeRequest({ requestId }) {
      closedRequestIds.push(requestId);
      return {
        requestId
      };
    },
    enterQueue() {
      return {
        duplicated: false,
        request: {
          requestId: 'post-generated',
          searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND
        }
      };
    },
    getRequest(requestId) {
      if (
        requestId === 'delete-existing' ||
        requestId === 'delete-error' ||
        requestId === 'status-error'
      ) {
        return {
          playerId: 'account:owner',
          requestId,
          searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND
        };
      }

      return null;
    },
    getRequestArtifacts() {
      return {
        latestCandidateSet: null,
        latestNotification: null,
        searchPolicy: {
          activeBandLevel: 0
        }
      };
    },
    refreshRequest(requestId) {
      refreshedRequestIds.push(requestId);
      return null;
    }
  };

  const rankedMatchmakingRequestPolicy = {
    evaluateRankedEntry(request) {
      if (request.headers['x-force-entry-error'] === 'true') {
        throw new Error('entry-evaluation-failure');
      }

      return {
        allowed: true,
        session: {
          accountId: 'account-post'
        }
      };
    },
    resolveOwnedRequestSession(request) {
      if (request.params.requestId === 'status-error') {
        throw new Error('status-resolution-failure');
      }

      if (request.params.requestId === 'delete-error') {
        throw new Error('delete-resolution-failure');
      }

      return {
        accountId: 'account:owner'
      };
    }
  };

  const rankedMatchmakingStatusMapper = {
    toQueueEntryAccepted(payload) {
      return {
        accepted: true,
        requestId: payload.request.requestId,
        statusPayloadWasNull: !Object.prototype.hasOwnProperty.call(payload, 'activeBandState')
      };
    },
    toStatusPayload() {
      return {
        activeBandState: 'initial',
        messageCode: 'RANKED_QUEUE_SEARCHING'
      };
    }
  };

  const controller = createRankedMatchmakingController({
    rankedMatchmakingQueueService,
    rankedMatchmakingRequestPolicy,
    rankedMatchmakingStatusMapper
  });

  const deleteMissingRequest = createMockRequest({
    method: 'DELETE'
  });
  deleteMissingRequest.params = {
    requestId: 'delete-missing'
  };
  const deleteMissingResponse = createMockResponse();
  let forwardedDeleteMissingError;
  controller.deleteRequest(deleteMissingRequest, deleteMissingResponse, (error) => {
    forwardedDeleteMissingError = error;
  });
  assert.equal(forwardedDeleteMissingError, undefined);
  assert.equal(deleteMissingResponse.statusCode, 404);

  const deleteExistingRequest = createMockRequest({
    method: 'DELETE'
  });
  deleteExistingRequest.params = {
    requestId: 'delete-existing'
  };
  const deleteExistingResponse = createMockResponse();
  let forwardedDeleteExistingError;
  controller.deleteRequest(deleteExistingRequest, deleteExistingResponse, (error) => {
    forwardedDeleteExistingError = error;
  });
  assert.equal(forwardedDeleteExistingError, undefined);
  assert.equal(deleteExistingResponse.statusCode, 204);
  assert.deepEqual(closedRequestIds, ['delete-existing']);

  const deleteErrorRequest = createMockRequest({
    method: 'DELETE'
  });
  deleteErrorRequest.params = {
    requestId: 'delete-error'
  };
  const deleteErrorResponse = createMockResponse();
  let forwardedDeleteError;
  controller.deleteRequest(deleteErrorRequest, deleteErrorResponse, (error) => {
    forwardedDeleteError = error;
  });
  assert.equal(forwardedDeleteError.message, 'delete-resolution-failure');

  const statusMissingRequest = createMockRequest({
    method: 'GET'
  });
  statusMissingRequest.params = {
    requestId: 'status-missing'
  };
  const statusMissingResponse = createMockResponse();
  let forwardedStatusMissingError;
  controller.getRequestStatus(statusMissingRequest, statusMissingResponse, (error) => {
    forwardedStatusMissingError = error;
  });
  assert.equal(forwardedStatusMissingError, undefined);
  assert.equal(statusMissingResponse.statusCode, 404);

  const statusErrorRequest = createMockRequest({
    method: 'GET'
  });
  statusErrorRequest.params = {
    requestId: 'status-error'
  };
  const statusErrorResponse = createMockResponse();
  let forwardedStatusError;
  controller.getRequestStatus(statusErrorRequest, statusErrorResponse, (error) => {
    forwardedStatusError = error;
  });
  assert.equal(forwardedStatusError.message, 'status-resolution-failure');
  assert.deepEqual(refreshedRequestIds, []);

  const postErrorRequest = createMockRequest({
    headers: {
      'x-force-entry-error': 'true'
    },
    method: 'POST'
  });
  const postErrorResponse = createMockResponse();
  let forwardedPostError;
  controller.postRequest(postErrorRequest, postErrorResponse, (error) => {
    forwardedPostError = error;
  });
  assert.equal(forwardedPostError.message, 'entry-evaluation-failure');

  const postAcceptedRequest = createMockRequest({
    method: 'POST'
  });
  const postAcceptedResponse = createMockResponse();
  let forwardedPostAcceptedError;
  controller.postRequest(postAcceptedRequest, postAcceptedResponse, (error) => {
    forwardedPostAcceptedError = error;
  });
  assert.equal(forwardedPostAcceptedError, undefined);
  assert.equal(postAcceptedResponse.statusCode, 202);
  assert.deepEqual(postAcceptedResponse._getJSONData(), {
    accepted: true,
    requestId: 'post-generated',
    statusPayloadWasNull: true
  });
});

test('router delegates post, get, and delete handlers to the ranked matchmaking controller', () => {
  const calls = [];
  const rankedMatchmakingRouter = createRankedMatchmakingRouter({
    rankedMatchmakingController: {
      deleteRequest() {
        calls.push('delete');
      },
      getRequestStatus() {
        calls.push('get');
      },
      postRequest() {
        calls.push('post');
      }
    }
  });

  const postLayer = rankedMatchmakingRouter.stack.find(
    (layer) =>
      layer.route?.path === '/matchmaking/ranked/requests' &&
      layer.route?.methods?.post
  );
  postLayer.route.stack[0].handle(
    createMockRequest({
      method: 'POST'
    }),
    createMockResponse(),
    () => {}
  );

  const getLayer = rankedMatchmakingRouter.stack.find(
    (layer) =>
      layer.route?.path === '/matchmaking/ranked/requests/:requestId' &&
      layer.route?.methods?.get
  );
  const getRequest = createMockRequest({
    method: 'GET'
  });
  getRequest.params = {
    requestId: 'request-get'
  };
  getLayer.route.stack[0].handle(getRequest, createMockResponse(), () => {});

  const deleteLayer = rankedMatchmakingRouter.stack.find(
    (layer) =>
      layer.route?.path === '/matchmaking/ranked/requests/:requestId' &&
      layer.route?.methods?.delete
  );
  const deleteRequest = createMockRequest({
    method: 'DELETE'
  });
  deleteRequest.params = {
    requestId: 'request-delete'
  };
  deleteLayer.route.stack[0].handle(deleteRequest, createMockResponse(), () => {});

  assert.deepEqual(calls, ['post', 'get', 'delete']);
});

test('selection service covers provisional established fallback denial and request-id tiebreak ordering', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingSelectionService = createRankedMatchmakingSelectionService({
    rankedMatchmakingRepository
  });

  const provisionalPolicy = createMatchmakingSearchPolicy({
    activeBandLevel: 0,
    allowEstablishedFallback: false,
    expansionBandStep: 100,
    expansionIntervalSeconds: 10,
    initialBandValue: 100,
    policyId: 'policy-provisional',
    preferProvisionalOpponents: true,
    requestId: 'request-provisional'
  });

  const provisionalResult = rankedMatchmakingSelectionService.evaluate({
    candidateRequests: [
      {
        playerId: 'account:established-opponent',
        ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
        ratingValue: 1450,
        requestId: 'candidate-established'
      }
    ],
    request: {
      playerId: 'account:provisional-requester',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.PROVISIONAL,
      ratingValue: null,
      requestId: 'request-provisional'
    },
    searchPolicy: provisionalPolicy,
    selectedAt: '2026-03-22T00:00:00.000Z'
  });

  assert.equal(provisionalResult.selectedCandidateRequest, null);
  assert.equal(provisionalResult.candidateSet.eligibleOpponentCount, 0);

  const establishedPolicy = createMatchmakingSearchPolicy({
    activeBandLevel: 0,
    allowEstablishedFallback: true,
    expansionBandStep: 100,
    expansionIntervalSeconds: 10,
    initialBandValue: 100,
    policyId: 'policy-established',
    preferProvisionalOpponents: false,
    requestId: 'request-established'
  });

  rankedMatchmakingRepository.setConnectionQuality(
    'account:requester-established',
    'account:opponent-a',
    90
  );
  rankedMatchmakingRepository.setConnectionQuality(
    'account:requester-established',
    'account:opponent-b',
    90
  );

  const tieBreakResult = rankedMatchmakingSelectionService.evaluate({
    candidateRequests: [
      {
        playerId: 'account:opponent-b',
        ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
        ratingValue: 1010,
        requestId: 'candidate-b'
      },
      {
        playerId: 'account:opponent-a',
        ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
        ratingValue: 1010,
        requestId: 'candidate-a'
      }
    ],
    request: {
      playerId: 'account:requester-established',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1000,
      requestId: 'request-established'
    },
    searchPolicy: establishedPolicy,
    selectedAt: '2026-03-22T00:00:10.000Z'
  });

  assert.equal(tieBreakResult.selectedCandidateRequest.requestId, 'candidate-a');
});

test('status mapper covers null-policy initial band and creation-delay message override', () => {
  const mapper = createRankedMatchmakingStatusMapper();

  const queueAcceptedPayload = mapper.toQueueEntryAccepted({
    request: {
      ratingStatus: 'established',
      requestId: 'request-status',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_INITIAL_BAND,
      timeoutAt: '2026-03-22T00:01:00.000Z',
      waitProgressSeconds: 0
    },
    searchPolicy: null
  });

  assert.equal(queueAcceptedPayload.activeBandState, 'initial');

  const requeuePayload = mapper.toStatusPayload({
    latestCandidateSet: null,
    latestNotification: {
      notificationType: MATCHMAKING_NOTIFICATION_TYPE.CREATION_DELAY
    },
    request: {
      matchId: null,
      ratingStatus: 'provisional',
      requestId: 'request-status',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE,
      timeoutAt: '2026-03-22T00:02:00.000Z',
      waitProgressSeconds: 19
    },
    searchPolicy: {
      activeBandLevel: 2,
      preferProvisionalOpponents: false
    }
  });

  assert.equal(requeuePayload.activeBandState, 'expanded');
  assert.equal(requeuePayload.messageCode, 'RANKED_QUEUE_CREATION_DELAY');

  const timeoutPayload = mapper.toStatusPayload({
    latestCandidateSet: null,
    latestNotification: null,
    request: {
      matchId: null,
      ratingStatus: 'established',
      requestId: 'request-timeout',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.TIMED_OUT,
      timeoutAt: '2026-03-22T00:06:00.000Z',
      waitProgressSeconds: 45
    },
    searchPolicy: {
      activeBandLevel: 0,
      preferProvisionalOpponents: false
    }
  });
  assert.equal(timeoutPayload.messageCode, 'RANKED_QUEUE_NO_MATCH_FOUND');

  const expandedPayload = mapper.toStatusPayload({
    latestCandidateSet: null,
    latestNotification: null,
    request: {
      matchId: null,
      ratingStatus: 'established',
      requestId: 'request-expanded',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND,
      timeoutAt: '2026-03-22T00:06:30.000Z',
      waitProgressSeconds: 12
    },
    searchPolicy: {
      activeBandLevel: 2,
      preferProvisionalOpponents: false
    }
  });
  assert.equal(expandedPayload.messageCode, 'RANKED_QUEUE_EXPANDED');
});

test('telemetry service records events through logger hooks and preserves event immutability', () => {
  const loggedEvents = [];
  const telemetry = createRankedMatchmakingTelemetryService({
    clock: createClock('2026-03-22T00:03:00.000Z'),
    logger: {
      info(event) {
        loggedEvents.push(event);
      }
    }
  });

  telemetry.recordCreationRecovery({
    requestId: 'request-telemetry-1'
  });
  telemetry.record('ranked_matchmaking.custom', {
    requestId: 'request-telemetry-custom'
  });
  telemetry.recordDuplicateSuppression({
    requestId: 'request-telemetry-2'
  });
  telemetry.recordTimeout({
    requestId: 'request-telemetry-3'
  });

  const listedEvents = telemetry.listEvents();
  listedEvents[0].metadata.requestId = 'mutated';

  assert.equal(loggedEvents.length, 4);
  assert.equal(telemetry.listEvents()[0].metadata.requestId, 'request-telemetry-1');

  const defaultTelemetry = createRankedMatchmakingTelemetryService();
  defaultTelemetry.recordTimeout({
    requestId: 'request-telemetry-default-clock'
  });
});

test('recovery service abandonment uses expanded searching state when active band level is expanded', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });

  const request = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:recover-a',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1200,
      requestId: 'request-recover-a',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5
    })
  );
  const opponentRequest = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:recover-b',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1195,
      requestId: 'request-recover-b',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5
    })
  );

  const attempt = rankedMatchmakingRecoveryService.createAttempt({
    request,
    selectedAt: '2026-03-22T00:04:10.000Z',
    selectedOpponentRequestId: opponentRequest.requestId
  });
  rankedMatchmakingRepository.reservePlayers({
    assignmentAttemptId: attempt.assignmentAttemptId,
    playerIds: [request.playerId, opponentRequest.playerId]
  });

  rankedMatchmakingRecoveryService.abandonAssignment({
    activeBandLevel: 2,
    attemptId: attempt.assignmentAttemptId,
    occurredAt: '2026-03-22T00:04:15.000Z',
    opponentRequest,
    reason: MATCH_ASSIGNMENT_FAILURE_REASON.PLAYER_BECAME_UNAVAILABLE,
    request
  });

  assert.equal(
    rankedMatchmakingRepository.getRequest(request.requestId).searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND
  );
  assert.equal(
    rankedMatchmakingRepository.getRequest(opponentRequest.requestId).searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.SEARCHING_EXPANDED_BAND
  );
});

test('recovery service falls back when match creation fails', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService,
    rankedMatchmakingMatchService: {
      ensureMatch() {
        return null;
      }
    }
  });

  const request = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:recover-fail-a',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1200,
      requestId: 'request-recover-fail-a',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5
    })
  );
  const opponentRequest = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:recover-fail-b',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1195,
      requestId: 'request-recover-fail-b',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5
    })
  );

  const attempt = rankedMatchmakingRecoveryService.createAttempt({
    request,
    selectedAt: '2026-03-22T00:04:10.000Z',
    selectedOpponentRequestId: opponentRequest.requestId
  });
  rankedMatchmakingRepository.reservePlayers({
    assignmentAttemptId: attempt.assignmentAttemptId,
    playerIds: [request.playerId, opponentRequest.playerId]
  });

  const recovery = rankedMatchmakingRecoveryService.resolveSuccessfulAssignment({
    attemptId: attempt.assignmentAttemptId,
    matchId: 'match-recover-fail',
    occurredAt: '2026-03-22T00:04:20.000Z',
    opponentRequest,
    request
  });

  assert.equal(
    recovery.recoveredRequest.searchState,
    RANKED_MATCHMAKING_REQUEST_STATUS.REQUEUED_AFTER_CREATION_FAILURE
  );
});

test('recovery service resolves assignments with fallback participant ids', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const publishedEvents = [];
  const rankedMatchmakingEventPublisher = {
    publish(event) {
      publishedEvents.push(event);
    }
  };
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService,
    rankedMatchmakingMatchService: {
      ensureMatch({ matchId }) {
        return {
          lobbyId: matchId,
          participantIdByPlayerId: {
            'account:resolve-a': 'participant-a'
          }
        };
      }
    }
  });

  const request = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:resolve-a',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1200,
      requestId: 'request-resolve-a',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5,
      participantId: null
    })
  );
  const opponentRequest = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:resolve-b',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1195,
      requestId: 'request-resolve-b',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5,
      participantId: 'participant-existing'
    })
  );

  const attempt = rankedMatchmakingRecoveryService.createAttempt({
    request,
    selectedAt: '2026-03-22T00:04:10.000Z',
    selectedOpponentRequestId: opponentRequest.requestId
  });
  rankedMatchmakingRepository.reservePlayers({
    assignmentAttemptId: attempt.assignmentAttemptId,
    playerIds: [request.playerId, opponentRequest.playerId]
  });

  const resolved = rankedMatchmakingRecoveryService.resolveSuccessfulAssignment({
    attemptId: attempt.assignmentAttemptId,
    matchId: 'match-resolved',
    occurredAt: '2026-03-22T00:04:20.000Z',
    opponentRequest,
    request
  });

  assert.equal(resolved.matchedRequest.participantId, 'participant-a');
  assert.equal(resolved.matchedOpponentRequest.participantId, 'participant-existing');
  assert.equal(publishedEvents.length >= 2, true);
});

test('recovery service allows clearing match assignment service', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });

  rankedMatchmakingRecoveryService.setMatchAssignmentService(undefined);
});

test('recovery service resolves assignments with null participant ids when no match service', () => {
  const rankedMatchmakingRepository = createRankedMatchmakingRepository();
  const rankedMatchmakingEventPublisher = createRankedMatchmakingEventPublisher();
  const rankedMatchmakingTelemetryService = createRankedMatchmakingTelemetryService();
  const rankedMatchmakingRecoveryService = createRankedMatchmakingRecoveryService({
    rankedMatchmakingEventPublisher,
    rankedMatchmakingRepository,
    rankedMatchmakingTelemetryService
  });

  const request = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:null-a',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1200,
      requestId: 'request-null-a',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5,
      participantId: null
    })
  );
  const opponentRequest = rankedMatchmakingRepository.createRequest(
    createRankedMatchmakingRequest({
      enteredQueueAt: '2026-03-22T00:04:00.000Z',
      playerId: 'account:null-b',
      ratingStatus: RANKED_MATCHMAKING_RATING_STATUS.ESTABLISHED,
      ratingValue: 1195,
      requestId: 'request-null-b',
      searchState: RANKED_MATCHMAKING_REQUEST_STATUS.RESERVED_FOR_ASSIGNMENT,
      timeoutAt: '2026-03-22T00:05:00.000Z',
      waitProgressSeconds: 5,
      participantId: null
    })
  );

  const attempt = rankedMatchmakingRecoveryService.createAttempt({
    request,
    selectedAt: '2026-03-22T00:04:10.000Z',
    selectedOpponentRequestId: opponentRequest.requestId
  });
  rankedMatchmakingRepository.reservePlayers({
    assignmentAttemptId: attempt.assignmentAttemptId,
    playerIds: [request.playerId, opponentRequest.playerId]
  });

  const resolved = rankedMatchmakingRecoveryService.resolveSuccessfulAssignment({
    attemptId: attempt.assignmentAttemptId,
    matchId: 'match-null',
    occurredAt: '2026-03-22T00:04:20.000Z',
    opponentRequest,
    request
  });

  assert.equal(resolved.matchedRequest.participantId, null);
  assert.equal(resolved.matchedOpponentRequest.participantId, null);
});
