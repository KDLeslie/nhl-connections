/* Purpose: Close remaining UC-40 API, middleware, model, and fallback-branch coverage gaps. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import { createGetOperationalSignalsController } from '../../src/api/matches/getOperationalSignals.js';
import { createGetReliabilitySummaryController } from '../../src/api/matches/getReliabilitySummary.js';
import { createGetSuspiciousAuditFeedController } from '../../src/api/matches/getSuspiciousAuditFeed.js';
import { createGetSuspiciousAuditSummaryController } from '../../src/api/matches/getSuspiciousAuditSummary.js';
import { createJoinMatchSessionController } from '../../src/api/matches/joinMatchSession.js';
import { createPostMatchActionController } from '../../src/api/matches/postMatchAction.js';
import { createSubscribeMatchUpdates } from '../../src/api/matches/subscribeMatchUpdates.js';
import { createMatchSessionGuard } from '../../src/api/middleware/matchSessionGuard.js';
import { GUEST_SESSION_STATUS } from '../../src/models/guest/guestSessionModel.js';
import { createActionValidityEvaluation } from '../../src/models/realtime/actionValidityEvaluation.js';
import { createMatchStateVersion } from '../../src/models/realtime/matchStateVersion.js';
import { MATCH_OPERATIONAL_SIGNAL_TYPE } from '../../src/models/realtime/matchOperationalSignal.js';
import { ROLES } from '../../src/security/roles.js';
import { createOperationalSignalRepository } from '../../src/services/realtime/operationalSignalRepository.js';
import { createRealtimeMatchService } from '../../src/services/realtime/realtimeMatchService.js';

function createMockResponse() {
  return {
    body: null,
    statusCode: null,
    json(payload) {
      this.body = payload;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('realtime controllers normalize inputs, describe subscriptions, and forward failures', () => {
  const listedSignals = [
    {
      matchId: 'match-api',
      signalId: 'signal-1',
      signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY
    }
  ];
  const repositoryCalls = [];
  const operationalSignalsController = createGetOperationalSignalsController({
    operationalSignalRepository: {
      listByMatch(matchId, filters) {
        repositoryCalls.push({
          filters,
          matchId
        });
        return listedSignals;
      }
    }
  });
  const operationalResponse = createMockResponse();
  let forwardedError = null;

  operationalSignalsController.get(
    {
      params: {
        matchId: 'match-api'
      },
      query: {
        from: '2026-03-25T12:00:00.000Z',
        participantId: 'participant-1',
        signalType: 'resync_delay',
        to: 123
      }
    },
    operationalResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(forwardedError, null);
  assert.deepEqual(repositoryCalls, [
    {
      filters: {
        from: '2026-03-25T12:00:00.000Z',
        participantId: 'participant-1',
        signalType: 'resync_delay',
        to: null
      },
      matchId: 'match-api'
    }
  ]);
  assert.equal(operationalResponse.statusCode, 200);
  assert.deepEqual(operationalResponse.body, {
    availableForPostMatchReview: true,
    matchId: 'match-api',
    signals: listedSignals
  });
  const boundedOperationalResponse = createMockResponse();
  forwardedError = null;
  operationalSignalsController.get(
    {
      params: {
        matchId: 'match-api'
      },
      query: {
        to: '2026-03-25T12:05:00.000Z'
      }
    },
    boundedOperationalResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.deepEqual(repositoryCalls[1], {
    filters: {
      from: null,
      participantId: null,
      signalType: null,
      to: '2026-03-25T12:05:00.000Z'
    },
    matchId: 'match-api'
  });

  const operationalFailure = new Error('signal lookup failed');
  createGetOperationalSignalsController({
    operationalSignalRepository: {
      listByMatch() {
        throw operationalFailure;
      }
    }
  }).get(
    {
      params: {
        matchId: 'match-api'
      },
      query: {}
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, operationalFailure);

  const reliabilityCalls = [];
  const reliabilityController = createGetReliabilitySummaryController({
    realtimeMatchService: {
      getReliabilitySummary(matchId) {
        reliabilityCalls.push(matchId);
        return {
          matchId,
          observed: {
            outageRecoveryWithin3SecondsRatePercent: 100
          },
          policy: {
            outageRecoveryWithin3SecondsRatePercent: 95
          },
          policyCompliant: true,
          review: {
            ignoredByController: true
          }
        };
      }
    }
  });
  const reliabilityResponse = createMockResponse();
  forwardedError = null;

  reliabilityController.get(
    {
      params: {
        matchId: 'match-summary'
      }
    },
    reliabilityResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(forwardedError, null);
  assert.deepEqual(reliabilityCalls, ['match-summary']);
  assert.deepEqual(reliabilityResponse.body, {
    matchId: 'match-summary',
    observed: {
      outageRecoveryWithin3SecondsRatePercent: 100
    },
    policy: {
      outageRecoveryWithin3SecondsRatePercent: 95
    },
    policyCompliant: true
  });

  const reliabilityFailure = new Error('summary unavailable');
  createGetReliabilitySummaryController({
    realtimeMatchService: {
      getReliabilitySummary() {
        throw reliabilityFailure;
      }
    }
  }).get(
    {
      params: {
        matchId: 'match-summary'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, reliabilityFailure);

  const suspiciousFeedCalls = [];
  const suspiciousFeedController = createGetSuspiciousAuditFeedController({
    realtimeMatchService: {
      getSuspiciousAuditFeed(matchId, filters) {
        suspiciousFeedCalls.push({
          filters,
          matchId
        });
        return [
          {
            actionId: 'audit-1',
            severity: 'normal'
          }
        ];
      }
    }
  });
  const suspiciousFeedResponse = createMockResponse();
  forwardedError = null;
  suspiciousFeedController.get(
    {
      params: {
        matchId: 'match-audit'
      },
      query: {
        from: '2026-03-27T12:00:00.000Z',
        participantId: 'participant-1',
        sessionId: 'session-1',
        to: '2026-03-27T12:05:00.000Z'
      }
    },
    suspiciousFeedResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.deepEqual(suspiciousFeedCalls, [
    {
      filters: {
        from: '2026-03-27T12:00:00.000Z',
        participantId: 'participant-1',
        sessionId: 'session-1',
        to: '2026-03-27T12:05:00.000Z'
      },
      matchId: 'match-audit'
    }
  ]);
  assert.equal(suspiciousFeedResponse.statusCode, 200);
  assert.deepEqual(suspiciousFeedResponse.body, {
    matchId: 'match-audit',
    records: [
      {
        actionId: 'audit-1',
        severity: 'normal'
      }
    ]
  });

  const suspiciousFeedFailure = new Error('audit feed unavailable');
  createGetSuspiciousAuditFeedController({
    realtimeMatchService: {
      getSuspiciousAuditFeed() {
        throw suspiciousFeedFailure;
      }
    }
  }).get(
    {
      params: {
        matchId: 'match-audit'
      },
      query: {}
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, suspiciousFeedFailure);

  const suspiciousSummaryCalls = [];
  const suspiciousSummaryController = createGetSuspiciousAuditSummaryController({
    realtimeMatchService: {
      getSuspiciousAuditSummary(matchId) {
        suspiciousSummaryCalls.push(matchId);
        return {
          matchId,
          suspiciousRejectionCount: 1
        };
      }
    }
  });
  const suspiciousSummaryResponse = createMockResponse();
  forwardedError = null;
  suspiciousSummaryController.get(
    {
      params: {
        matchId: 'match-audit'
      }
    },
    suspiciousSummaryResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.deepEqual(suspiciousSummaryCalls, ['match-audit']);
  assert.deepEqual(suspiciousSummaryResponse.body, {
    matchId: 'match-audit',
    suspiciousRejectionCount: 1
  });

  const suspiciousSummaryFailure = new Error('audit summary unavailable');
  createGetSuspiciousAuditSummaryController({
    realtimeMatchService: {
      getSuspiciousAuditSummary() {
        throw suspiciousSummaryFailure;
      }
    }
  }).get(
    {
      params: {
        matchId: 'match-audit'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, suspiciousSummaryFailure);

  const joinCalls = [];
  const joinController = createJoinMatchSessionController({
    realtimeMatchService: {
      joinOrResync(payload) {
        joinCalls.push(payload);
        if (payload.mode === 'join' && payload.matchId === 'match-join-error') {
          throw new Error('join failed');
        }
        return {
          ok: true,
          stateVersion: payload.mode === 'join' ? 1 : 2
        };
      }
    }
  });
  const joinResponse = createMockResponse();
  forwardedError = null;

  joinController.join(
    {
      body: {
        resyncDelayMs: 1500
      },
      matchActor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-join'
      }
    },
    joinResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  const resyncResponse = createMockResponse();
  forwardedError = null;
  joinController.resync(
    {
      body: {
        resyncDelayMs: 'not-a-number'
      },
      matchActor: {
        guestSessionId: 'guest-1',
        role: ROLES.GUEST_USER
      },
      matchParticipant: {
        participantId: 'participant-2'
      },
      params: {
        matchId: 'match-resync'
      }
    },
    resyncResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );

  assert.equal(forwardedError, null);
  assert.deepEqual(joinCalls, [
    {
      actor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchId: 'match-join',
      mode: 'join',
      participantId: 'participant-1',
      resyncDelayMs: 1500
    },
    {
      actor: {
        guestSessionId: 'guest-1',
        role: ROLES.GUEST_USER
      },
      matchId: 'match-resync',
      mode: 'resync',
      participantId: 'participant-2',
      resyncDelayMs: 0
    }
  ]);
  assert.equal(joinResponse.statusCode, 200);
  assert.equal(resyncResponse.statusCode, 200);

  joinController.join(
    {
      body: {},
      matchActor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-join-error'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError.message, 'join failed');

  const subscribeCalls = [];
  const unsubscribeToken = Symbol('unsubscribe');
  const subscribeHelper = createSubscribeMatchUpdates({
    realtimeMatchService: {
      getMatch(matchId) {
        subscribeCalls.push({
          matchId,
          method: 'getMatch'
        });
        return {
          matchId
        };
      },
      subscribe(matchId, listener) {
        subscribeCalls.push({
          listener,
          matchId,
          method: 'subscribe'
        });
        return unsubscribeToken;
      }
    }
  });
  const listener = () => {};

  assert.deepEqual(subscribeHelper.describe('match-subscribe'), {
    channel: 'match/match-subscribe/authoritative-state',
    eventTypes: [
      'authoritative_state_updated',
      'action_conflict_resolved',
      'participant_connection_state_changed'
    ],
    matchId: 'match-subscribe'
  });
  assert.equal(subscribeHelper.subscribe('match-subscribe', listener), unsubscribeToken);
  assert.deepEqual(
    subscribeCalls.map((entry) => ({
      matchId: entry.matchId,
      method: entry.method
    })),
    [
      {
        matchId: 'match-subscribe',
        method: 'getMatch'
      },
      {
        matchId: 'match-subscribe',
        method: 'subscribe'
      }
    ]
  );
});

test('post match action controller maps accepted, conflict, invalid, and thrown outcomes', () => {
  const submitCalls = [];
  const expectedFailure = new Error('submit failed');
  const controller = createPostMatchActionController({
    realtimeMatchService: {
      submitAction(payload) {
        submitCalls.push(payload);
        if (payload.action.forceError) {
          throw expectedFailure;
        }
        if (payload.action.kind === 'conflict') {
          return {
            validationStatus: 'rejected_conflict',
            winningActionId: 'action-winning'
          };
        }
        if (payload.action.kind === 'invalid') {
          return {
            reason: 'bad move',
            validationStatus: 'rejected_invalid'
          };
        }
        return {
          stateVersion: 2,
          validationStatus: 'accepted'
        };
      }
    }
  });

  let forwardedError = null;
  const acceptedResponse = createMockResponse();
  controller.post(
    {
      body: {
        kind: 'accepted'
      },
      matchActor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-post'
      }
    },
    acceptedResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.equal(acceptedResponse.statusCode, 202);
  assert.equal(acceptedResponse.body.validationStatus, 'accepted');

  const nullBodyResponse = createMockResponse();
  forwardedError = null;
  controller.post(
    {
      body: null,
      matchActor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-post'
      }
    },
    nullBodyResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.equal(nullBodyResponse.statusCode, 202);
  assert.deepEqual(nullBodyResponse.body, {
    stateVersion: 2,
    validationStatus: 'accepted'
  });

  const conflictResponse = createMockResponse();
  forwardedError = null;
  controller.post(
    {
      body: {
        kind: 'conflict'
      },
      matchActor: {
        guestSessionId: 'guest-1',
        role: ROLES.GUEST_USER
      },
      matchParticipant: {
        participantId: 'participant-2'
      },
      params: {
        matchId: 'match-post'
      }
    },
    conflictResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.equal(conflictResponse.statusCode, 409);
  assert.equal(conflictResponse.body.validationStatus, 'rejected_conflict');

  const invalidResponse = createMockResponse();
  forwardedError = null;
  controller.post(
    {
      body: {
        kind: 'invalid'
      },
      matchActor: {
        accountId: 'account-2',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-3'
      },
      params: {
        matchId: 'match-post'
      }
    },
    invalidResponse,
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, null);
  assert.equal(invalidResponse.statusCode, 422);
  assert.equal(invalidResponse.body.validationStatus, 'rejected_invalid');

  controller.post(
    {
      body: {
        forceError: true
      },
      matchActor: {
        accountId: 'account-1',
        role: ROLES.REGISTERED_USER
      },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-post'
      }
    },
    createMockResponse(),
    (error) => {
      forwardedError = error ?? null;
    }
  );
  assert.equal(forwardedError, expectedFailure);
  assert.deepEqual(
    submitCalls.map((call) => ({
      action: call.action,
      matchId: call.matchId,
      participantId: call.participantId
    })),
    [
      {
        action: {
          kind: 'accepted'
        },
        matchId: 'match-post',
        participantId: 'participant-1'
      },
      {
        action: {},
        matchId: 'match-post',
        participantId: 'participant-1'
      },
      {
        action: {
          kind: 'conflict'
        },
        matchId: 'match-post',
        participantId: 'participant-2'
      },
      {
        action: {
          kind: 'invalid'
        },
        matchId: 'match-post',
        participantId: 'participant-3'
      },
      {
        action: {
          forceError: true
        },
        matchId: 'match-post',
        participantId: 'participant-1'
      }
    ]
  );
});

test('match session guard covers registered, guest, admin, and error forwarding paths', () => {
  const authorizeActionCalls = [];
  const authorizeReviewCalls = [];
  const expectedReviewFailure = new ApiError({
    errorCode: 'review_denied',
    message: 'review denied',
    status: 403
  });
  const guard = createMatchSessionGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'registered-active') {
          return {
            accountId: 'account-1',
            role: ROLES.REGISTERED_USER,
            status: 'active'
          };
        }
        if (sessionId === 'registered-inactive') {
          return {
            accountId: 'account-1',
            role: ROLES.REGISTERED_USER,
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
            status: GUEST_SESSION_STATUS.ACTIVE
          };
        }
        if (guestSessionId === 'guest-inactive') {
          return {
            guestSessionId,
            status: 'expired'
          };
        }
        return null;
      }
    },
    realtimeMatchService: {
      authorizeActionActor(payload) {
        authorizeActionCalls.push(payload);
        return {
          participantId: payload.participantId
        };
      },
      authorizeReviewActor(payload) {
        authorizeReviewCalls.push(payload);
        if (payload.matchId === 'match-review-error') {
          throw expectedReviewFailure;
        }
        return null;
      }
    }
  });

  const participantMiddleware = guard.requireParticipant();
  const registeredRequest = {
    headers: {
      'x-match-participant-id': ' participant-1 ',
      'x-session-id': ' registered-active '
    },
    params: {
      matchId: 'match-registered'
    },
    query: {}
  };
  let forwarded = 'unset';
  participantMiddleware(registeredRequest, null, (error) => {
    forwarded = error ?? null;
  });

  assert.equal(forwarded, null);
  assert.deepEqual(registeredRequest.matchActor, {
    accountId: 'account-1',
    role: ROLES.REGISTERED_USER,
    sessionId: 'registered-active'
  });
  assert.deepEqual(registeredRequest.matchParticipant, {
    participantId: 'participant-1'
  });
  assert.deepEqual(authorizeActionCalls[0], {
    actor: registeredRequest.matchActor,
    matchId: 'match-registered',
    participantId: 'participant-1'
  });

  const guestRequest = {
    headers: {
      'x-guest-session-id': 'guest-active',
      'x-player-role': ROLES.GUEST_USER
    },
    params: {
      matchId: 'match-guest'
    },
    query: {
      participantId: 'participant-guest'
    }
  };
  participantMiddleware(guestRequest, null, (error) => {
    forwarded = error ?? null;
  });
  assert.equal(forwarded, null);
  assert.deepEqual(guestRequest.matchActor, {
    guestSessionId: 'guest-active',
    role: ROLES.GUEST_USER
  });
  assert.deepEqual(guestRequest.matchParticipant, {
    participantId: 'participant-guest'
  });

  participantMiddleware(
    {
      headers: {},
      params: {
        matchId: 'match-missing-session'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded instanceof ApiError, true);
  assert.equal(forwarded.status, 401);
  assert.equal(forwarded.message, 'A valid match session is required.');

  participantMiddleware(
    {
      headers: {
        'x-session-id': 'registered-inactive'
      },
      params: {
        matchId: 'match-registered-invalid'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded instanceof ApiError, true);
  assert.equal(forwarded.message, 'A valid registered match session is required.');

  participantMiddleware(
    {
      headers: {
        'x-guest-session-id': 'guest-inactive',
        'x-player-role': ROLES.GUEST_USER
      },
      params: {
        matchId: 'match-guest-invalid'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded instanceof ApiError, true);
  assert.equal(forwarded.message, 'A valid guest match session is required.');

  participantMiddleware(
    {
      headers: {
        'x-player-role': ROLES.GUEST_USER
      },
      params: {
        matchId: 'match-guest-missing-session-id'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded instanceof ApiError, true);
  assert.equal(forwarded.message, 'A valid guest match session is required.');

  participantMiddleware(
    {
      headers: {
        'x-session-id': 'registered-active'
      },
      params: {
        matchId: 'match-missing-participant'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded instanceof ApiError, true);
  assert.equal(forwarded.status, 403);
  assert.equal(forwarded.message, 'An active match participant identifier is required.');

  const reviewMiddleware = guard.requireReviewAccess();
  const adminRequest = {
    headers: {
      'x-player-role': ROLES.ADMIN
    },
    params: {
      matchId: 'match-review-admin'
    },
    query: {}
  };
  reviewMiddleware(adminRequest, null, (error) => {
    forwarded = error ?? null;
  });

  assert.equal(forwarded, null);
  assert.deepEqual(adminRequest.matchActor, {
    role: ROLES.ADMIN
  });
  assert.equal(adminRequest.matchParticipant, null);
  assert.deepEqual(authorizeReviewCalls[0], {
    actor: {
      role: ROLES.ADMIN
    },
    matchId: 'match-review-admin',
    participantId: null
  });

  const registeredReviewRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'registered-active'
    },
    params: {
      matchId: 'match-review-registered'
    },
    query: {}
  };
  reviewMiddleware(registeredReviewRequest, null, (error) => {
    forwarded = error ?? null;
  });
  assert.equal(forwarded, null);
  assert.deepEqual(registeredReviewRequest.matchParticipant, {
    participantId: 'participant-1'
  });

  reviewMiddleware(
    {
      headers: {
        'x-match-participant-id': 'participant-guest',
        'x-player-role': ROLES.GUEST_USER,
        'x-guest-session-id': 'guest-active'
      },
      params: {
        matchId: 'match-review-error'
      },
      query: {}
    },
    null,
    (error) => {
      forwarded = error ?? null;
    }
  );
  assert.equal(forwarded, expectedReviewFailure);
});

test('realtime models and default service fallbacks cover remaining invalid and defensive branches', () => {
  const evaluation = createActionValidityEvaluation({
    actionId: 'action-1',
    canonicalRelationshipValid: false,
    evaluatedAt: '2026-03-25T12:00:00.000Z',
    gameplayRuleValid: false,
    participantId: 'participant-1',
    sessionValid: false,
    timerStateEligible: false,
    turnOwnershipValid: false
  });
  assert.equal(evaluation.valid, false);
  assert.deepEqual(evaluation.reasons, [
    'turn_not_owned_by_participant',
    'timer_expired',
    'match_session_invalid',
    'gameplay_rule_invalid',
    'canonical_relationship_invalid'
  ]);

  assert.throws(
    () =>
      createMatchStateVersion({
        matchId: '',
        publishedAt: '2026-03-25T12:00:00.000Z',
        state: {},
        stateVersion: 0
      }),
    /matchId must be a non-empty string\./
  );
  assert.throws(
    () =>
      createMatchStateVersion({
        matchId: 'match-version',
        publishedAt: '2026-03-25T12:00:00.000Z',
        state: {},
        stateVersion: -1
      }),
    /stateVersion must be a non-negative integer\./
  );
  assert.deepEqual(
    createMatchStateVersion({
      matchId: 'match-version',
      publishedAt: '2026-03-25T12:00:00.000Z',
      stateVersion: 1
    }).state,
    {}
  );

  const defaultRepository = createOperationalSignalRepository();
  const recordedSignal = defaultRepository.record({
    details: {
      delayMs: 250
    },
    matchId: 'match-default-repository',
    recordedAt: '2026-03-25T12:00:00.000Z',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 250
  });
  recordedSignal.details.delayMs = 999;
  assert.equal(
    defaultRepository.listByMatch('match-default-repository')[0].details.delayMs,
    250
  );
  const secondRecordedSignal = defaultRepository.record({
    details: {
      delayMs: 500
    },
    matchId: 'match-default-repository',
    participantId: 'participant-2',
    recordedAt: '2026-03-25T12:00:01.000Z',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 500
  });
  secondRecordedSignal.details.delayMs = 0;
  assert.equal(defaultRepository.listByMatch('match-default-repository').length, 2);
  assert.equal(
    defaultRepository.listByMatch('match-default-repository')[1].details.delayMs,
    500
  );
  const storedSignals = defaultRepository.listByMatch('match-default-repository', {});
  storedSignals[0].details.delayMs = -1;
  assert.equal(storedSignals.length, 2);
  assert.equal(
    defaultRepository.listByMatch('match-default-repository', {})[0].details.delayMs,
    250
  );

  const service = createRealtimeMatchService();
  service.createMatch({
    matchId: 'match-fallbacks',
    participants: [
      {
        accountId: 'account-1',
        participantId: 'participant-1',
        role: ROLES.REGISTERED_USER
      }
    ],
    turnOwnerParticipantId: 'participant-1'
  });

  assert.deepEqual(service.getOperationalSignals('match-fallbacks'), []);
  assert.throws(
    () =>
      service.authorizeActionActor({
        actor: {
          accountId: 'account-1',
          role: ROLES.REGISTERED_USER
        },
        matchId: 'match-fallbacks',
        participantId: 'missing-participant'
      }),
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.errorCode === 'match_submission_forbidden'
  );
});
