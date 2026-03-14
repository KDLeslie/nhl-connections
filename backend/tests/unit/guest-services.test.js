/* Purpose: Cover guest-play policy, lifecycle, authz, and observability branches at the unit level. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, toErrorResponse } from '../../src/api/error-handler.js';
import { createGuestAuthzGuard } from '../../src/api/guest/guestAuthzGuard.js';
import { createGuestOperationalEventModel } from '../../src/models/guest/guestOperationalEventModel.js';
import {
  createGuestSessionModel,
  GUEST_TERMINATION_REASONS
} from '../../src/models/guest/guestSessionModel.js';
import { createGuestThrottlePolicyModel } from '../../src/models/guest/guestThrottlePolicyModel.js';
import {
  createCooldownPolicy
} from '../../src/services/guest/cooldownPolicy.js';
import {
  createGuestOperationalEventService
} from '../../src/services/guest/guestOperationalEventService.js';
import {
  createGuestRealtimeIntegrityService
} from '../../src/services/guest/guestRealtimeIntegrityService.js';
import { createGuestSessionManager } from '../../src/services/guest/guestSessionManager.js';
import {
  createGuestStartFlowService
} from '../../src/services/guest/guestStartFlowService.js';
import { createRetryWindowPolicy } from '../../src/services/guest/retryWindowPolicy.js';
import { createFakeClock } from '../helpers/test-app.js';

function createGuestDependencies(clock, testControls = {}) {
  const guestOperationalEventModel = createGuestOperationalEventModel();
  const guestOperationalEventService = createGuestOperationalEventService({
    clock: { now: () => clock.now() },
    guestOperationalEventModel
  });
  const guestSessionModel = createGuestSessionModel();
  const retryWindowPolicy = createRetryWindowPolicy({
    clock: { now: () => clock.now() }
  });
  const guestSessionManager = createGuestSessionManager({
    clock: { now: () => clock.now() },
    guestOperationalEventService,
    guestSessionModel,
    retryWindowPolicy,
    testControls
  });
  const guestRealtimeIntegrityService = createGuestRealtimeIntegrityService({
    clock: { now: () => clock.now() },
    testControls
  });
  const guestStartFlowService = createGuestStartFlowService({
    afterSafeRetryFailure: testControls.afterGuestStartFailure,
    clock: { now: () => clock.now() },
    guestRealtimeIntegrityService,
    guestSessionManager,
    retryWindowPolicy
  });

  return {
    guestOperationalEventModel,
    guestOperationalEventService,
    guestRealtimeIntegrityService,
    guestSessionManager,
    guestSessionModel,
    guestStartFlowService,
    retryWindowPolicy
  };
}

test('ApiError details merge into the serialized response body', () => {
  const response = toErrorResponse(new ApiError({
    details: {
      safeRetryState: true
    },
    errorCode: 'GUEST_ERROR',
    message: 'Retry from the entry point.',
    status: 503
  }));

  assert.deepEqual(response, {
    body: {
      errorCode: 'GUEST_ERROR',
      message: 'Retry from the entry point.',
      safeRetryState: true
    },
    status: 503
  });
});

test('guest authz guard allows anonymous create and rejects non-guest retry credentials', () => {
  const guard = createGuestAuthzGuard();
  let nextError = null;

  guard.allowAnonymousCreate()(
    { headers: {} },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, null);

  guard.allowAnonymousCreate()(
    {
      headers: {
        'x-player-role': 'registered_user'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.errorCode, 'GUEST_SESSION_FORBIDDEN');

  guard.requireGuestSession()(
    {
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'registered_user'
      },
      params: {
        guestSessionId: 'guest-1'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError instanceof ApiError, true);
  assert.equal(nextError.errorCode, 'GUEST_SESSION_FORBIDDEN');

  guard.requireGuestSession()(
    {
      headers: {
        'x-guest-session-id': 'guest-2',
        'x-player-role': 'guest_user'
      },
      params: {
        guestSessionId: 'guest-1'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError.errorCode, 'GUEST_SESSION_FORBIDDEN');

  guard.requireGuestSession()(
    {
      headers: {
        'x-guest-session-id': 'guest-1',
        'x-player-role': 'guest_user'
      },
      params: {
        guestSessionId: 'guest-1'
      }
    },
    {},
    (error) => {
      nextError = error ?? null;
    }
  );
  assert.equal(nextError, null);
});

test('guest models support missing, saved, updated, and redacted states', () => {
  const sessionModel = createGuestSessionModel();
  const throttleModel = createGuestThrottlePolicyModel();
  const eventModel = createGuestOperationalEventModel();
  const session = sessionModel.create({
    createdAt: '2026-03-14T12:00:00.000Z',
    modeAccess: ['casual', 'ranked'],
    preferredMode: 'casual',
    role: 'guest_user'
  });

  assert.equal(sessionModel.has(session.guestSessionId), true);
  assert.equal(sessionModel.findById('missing'), null);
  assert.equal(
    sessionModel.update('missing', (current) => current),
    null
  );

  sessionModel.update(session.guestSessionId, (current) => ({
    ...current,
    status: 'retry_pending'
  }));
  assert.equal(sessionModel.listAll()[0].status, 'retry_pending');
  assert.equal(sessionModel.countAll(), 1);

  assert.equal(throttleModel.findByIdentityKey('missing'), null);
  throttleModel.save({
    cooldownUntil: null,
    failedAttemptsInWindow: 1,
    failureWindowStartAt: '2026-03-14T12:00:00.000Z',
    identityKey: 'anon-1',
    lastThrottleEventAt: null
  });
  assert.equal(throttleModel.countAll(), 1);
  throttleModel.clear('anon-1');
  assert.equal(throttleModel.listAll().length, 0);

  eventModel.record({
    eventId: 'event-1',
    eventType: 'create_failed',
    guestSessionId: session.guestSessionId,
    metadata: {
      attempts: ['token-1', { nestedSecret: 'hidden-array-secret' }],
      credentialHint: 'secret-token',
      nested: {
        passwordValue: 'hidden'
      }
    },
    occurredAt: '2026-03-14T12:00:00.000Z'
  });
  assert.deepEqual(eventModel.listEvents()[0].metadata, {
    attempts: ['token-1', { nestedSecret: '[REDACTED]' }],
    credentialHint: '[REDACTED]',
    nested: {
      passwordValue: '[REDACTED]'
    }
  });
  eventModel.reset();
  assert.equal(eventModel.countAll(), 0);
});

test('guest operational event service records provided timestamps and resets stored events', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const guestOperationalEventModel = createGuestOperationalEventModel();
  const guestOperationalEventService = createGuestOperationalEventService({
    clock: { now: () => clock.now() },
    guestOperationalEventModel
  });

  guestOperationalEventService.record({
    eventType: 'create_failed',
    guestSessionId: 'guest-1',
    occurredAt: '2026-03-14T11:59:00.000Z'
  });

  assert.equal(
    guestOperationalEventService.listEvents()[0].occurredAt,
    '2026-03-14T11:59:00.000Z'
  );

  guestOperationalEventService.reset();
  assert.deepEqual(guestOperationalEventService.listEvents(), []);
});

test('retry window policy opens, describes, and expires quantified retry windows', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const retryWindowPolicy = createRetryWindowPolicy({
    clock: { now: () => clock.now() }
  });
  const window = retryWindowPolicy.openWindow();

  assert.equal(retryWindowPolicy.isExpired({
    retryWindowExpiresAt: null
  }), false);
  assert.equal(retryWindowPolicy.describe({
    retryAttemptCount: 0,
    retryWindowExpiresAt: null
  }), null);
  assert.deepEqual(retryWindowPolicy.describe({
    retryAttemptCount: 0,
    retryWindowExpiresAt: window.retryWindowExpiresAt
  }), {
    allowedAttempts: 1,
    expiresInSeconds: 180,
    remainingAttempts: 1
  });
  assert.deepEqual(retryWindowPolicy.describe({
    retryWindowExpiresAt: window.retryWindowExpiresAt
  }), {
    allowedAttempts: 1,
    expiresInSeconds: 180,
    remainingAttempts: 1
  });
  clock.advanceByMilliseconds(181000);
  assert.equal(retryWindowPolicy.isExpired({
    retryWindowExpiresAt: window.retryWindowExpiresAt
  }), true);
});

test('cooldown policy covers active cooldowns, expiry cleanup, and threshold activation', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const guestOperationalEventService = createGuestOperationalEventService({
    clock: { now: () => clock.now() },
    guestOperationalEventModel: createGuestOperationalEventModel()
  });
  const guestThrottlePolicyModel = createGuestThrottlePolicyModel();
  const cooldownPolicy = createCooldownPolicy({
    clock: { now: () => clock.now() },
    guestOperationalEventService,
    guestThrottlePolicyModel
  });

  assert.equal(cooldownPolicy.recordCreationFailure('anon-1'), null);
  assert.equal(cooldownPolicy.recordCreationFailure('anon-1'), null);
  const throttleError = cooldownPolicy.recordCreationFailure('anon-1');
  assert.equal(throttleError instanceof ApiError, true);
  assert.equal(throttleError.details.retryAfterSeconds, 120);
  assert.equal(guestOperationalEventService.listEvents()[0].eventType, 'cooldown_triggered');

  assert.throws(
    () => cooldownPolicy.assertCreationAllowed('anon-1'),
    /Guest play is temporarily unavailable/u
  );

  clock.advanceByMilliseconds(121000);
  cooldownPolicy.assertCreationAllowed('anon-1');
  assert.equal(guestThrottlePolicyModel.findByIdentityKey('anon-1'), null);
});

test('guest session manager rejects invalid modes, expires retry windows, and logs reuse attempts', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const {
    guestOperationalEventService,
    guestSessionManager,
    guestSessionModel,
    retryWindowPolicy
  } = createGuestDependencies(clock);
  const session = guestSessionManager.createSession({
    mode: 'ranked'
  });

  assert.equal(session.preferredMode, 'ranked');
  assert.throws(
    () => guestSessionManager.resolveMode('unknown'),
    /not enabled/u
  );
  assert.throws(
    () => guestSessionManager.getRequiredSession('missing-session'),
    /already ended/u
  );
  assert.equal(
    guestOperationalEventService.listEvents().at(-1).eventType,
    'terminated_reuse_attempt'
  );

  const retrySession = guestSessionManager.openRetryWindow({
    guestSessionId: session.guestSessionId
  });
  assert.equal(retryWindowPolicy.describe(retrySession).remainingAttempts, 1);

  const consumedRetry = guestSessionManager.prepareRetry(session.guestSessionId);
  assert.equal(consumedRetry.retryAttemptCount, 1);

  const nullRetryCountSession = guestSessionManager.createSession({
    mode: 'casual'
  });
  guestSessionManager.openRetryWindow({
    guestSessionId: nullRetryCountSession.guestSessionId
  });
  guestSessionModel.update(nullRetryCountSession.guestSessionId, (current) => ({
    ...current,
    retryAttemptCount: undefined
  }));
  const preparedRetryFromUndefinedCount = guestSessionManager.prepareRetry(
    nullRetryCountSession.guestSessionId
  );
  assert.equal(preparedRetryFromUndefinedCount.retryAttemptCount, 1);

  const activeSession = guestSessionManager.createSession({
    mode: 'practice'
  });
  assert.throws(
    () => guestSessionManager.prepareRetry(activeSession.guestSessionId),
    /not currently waiting for a retry/u
  );

  const nextSession = guestSessionModel.update(session.guestSessionId, (current) => ({
    ...current,
    retryAttemptCount: 1,
    status: 'retry_pending'
  }));
  assert.equal(nextSession.retryAttemptCount, 1);
  assert.throws(
    () => guestSessionManager.prepareRetry(session.guestSessionId),
    /already ended/u
  );

  const terminableSession = guestSessionManager.createSession({
    mode: 'private_lobby'
  });
  guestSessionModel.update(terminableSession.guestSessionId, (current) => ({
    ...current,
    retryAttemptCount: undefined
  }));
  const terminatedSession = guestSessionManager.terminateSession({
    guestSessionId: terminableSession.guestSessionId,
    reason: GUEST_TERMINATION_REASONS.PLAYER_EXIT
  });
  assert.equal(terminatedSession.retryAttemptCount, 0);

  const nullPlayerStateSession = guestSessionManager.createSession({
    mode: 'casual'
  });
  guestSessionModel.update(nullPlayerStateSession.guestSessionId, (current) => ({
    ...current,
    playerState: null
  }));
  const restoredWithoutPlayerState = guestSessionManager.restoreActiveSession({
    gameSessionId: 'game-null-player-state',
    guestSessionId: nullPlayerStateSession.guestSessionId,
    mode: 'casual'
  });
  assert.equal(restoredWithoutPlayerState.playerState, null);

  const expiringSession = guestSessionManager.createSession({
    mode: 'casual'
  });
  guestSessionManager.openRetryWindow({
    guestSessionId: expiringSession.guestSessionId
  });
  clock.advanceByMilliseconds(181000);
  const expiredSession = guestSessionManager.findSession(expiringSession.guestSessionId);
  assert.equal(expiredSession.status, 'terminated');
  assert.equal(expiredSession.terminationReason, GUEST_TERMINATION_REASONS.RETRY_WINDOW_EXPIRED);
  assert.equal(
    guestOperationalEventService.listEvents().some(
      (event) => event.eventType === 'retry_window_expired'
    ),
    true
  );
});

test('guest realtime integrity service covers failure, cleanup, success, and exit branches', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const service = createGuestRealtimeIntegrityService({
    clock: { now: () => clock.now() },
    testControls: {
      initialGameStartFailuresRemaining: 1,
      retryGameStartFailuresRemaining: 1
    }
  });

  assert.equal(service.cleanupPartialGameSession({
    guestSessionId: 'guest-1'
  }), null);

  assert.throws(
    () => service.startGameSession({
      guestSessionId: 'guest-1',
      mode: 'ranked'
    }),
    /could not be started/u
  );
  const failureSession = service.listGameSessions()[0];
  assert.equal(failureSession.status, 'failed_to_start');
  service.cleanupPartialGameSession({
    guestSessionId: 'guest-1',
    partialGameSessionId: failureSession.gameSessionId
  });
  assert.equal(service.listGameSessions()[0].status, 'ended');

  const retryFailure = assert.throws(
    () => service.startGameSession({
      guestSessionId: 'guest-1',
      isRetry: true,
      mode: 'ranked'
    }),
    /could not be started/u
  );
  void retryFailure;

  const activeGame = service.startGameSession({
    guestSessionId: 'guest-2',
    mode: 'casual'
  });
  assert.equal(activeGame.validationAuthority, 'server_authoritative');
  assert.equal(service.endGameSession(null), null);
  assert.equal(service.endGameSession(activeGame.gameSessionId).status, 'ended');
  assert.equal(service.listIntegrityLog().length > 0, true);
});

test('guest start flow handles generic failures without partial session ids', () => {
  const clock = createFakeClock('2026-03-14T12:00:00.000Z');
  const cleanupCalls = [];
  const terminateCalls = [];
  const service = createGuestStartFlowService({
    clock: { now: () => clock.now() },
    guestRealtimeIntegrityService: {
      cleanupPartialGameSession(details) {
        cleanupCalls.push(details);
        return null;
      },
      startGameSession({ isRetry = false }) {
        throw new Error(isRetry ? 'retry start failed' : 'initial start failed');
      }
    },
    guestSessionManager: {
      createSession() {
        return {
          guestSessionId: 'guest-1',
          preferredMode: 'casual'
        };
      },
      openRetryWindow() {
        return {
          guestSessionId: 'guest-1',
          preferredMode: 'casual',
          retryAttemptCount: 0,
          retryWindowExpiresAt: '2026-03-14T12:03:00.000Z',
          status: 'retry_pending'
        };
      },
      prepareRetry() {
        return {
          guestSessionId: 'guest-1',
          preferredMode: 'casual'
        };
      },
      restoreActiveSession() {
        throw new Error('not reached');
      },
      terminateSession(details) {
        terminateCalls.push(details);
      }
    },
    retryWindowPolicy: {
      describe() {
        return {
          allowedAttempts: 1,
          expiresInSeconds: 180,
          remainingAttempts: 1
        };
      }
    }
  });

  const initialResult = service.startGuestPlay({
    mode: 'casual'
  });
  assert.equal(initialResult.kind, 'safe_retry');
  assert.deepEqual(cleanupCalls[0], {
    guestSessionId: 'guest-1',
    partialGameSessionId: null
  });

  assert.throws(
    () => service.retryGuestPlay({
      guestSessionId: 'guest-1'
    }),
    /could not be started again/u
  );
  assert.deepEqual(cleanupCalls[1], {
    guestSessionId: 'guest-1',
    partialGameSessionId: null
  });
  assert.deepEqual(terminateCalls, [{
    guestSessionId: 'guest-1',
    reason: 'retry_failed'
  }]);
});

test('guest start-flow service covers safe-retry success, timeout guardrail, retry success, and retry failure', () => {
  const successClock = createFakeClock('2026-03-14T12:00:00.000Z');
  const successDeps = createGuestDependencies(successClock, {
    initialGameStartFailuresRemaining: 1
  });
  const safeRetry = successDeps.guestStartFlowService.startGuestPlay({
    mode: 'ranked'
  });
  assert.equal(safeRetry.kind, 'safe_retry');
  assert.equal(safeRetry.retryWindow.remainingAttempts, 1);

  const retryResult = successDeps.guestStartFlowService.retryGuestPlay({
    guestSessionId: safeRetry.session.guestSessionId
  });
  assert.equal(retryResult.kind, 'success');
  assert.equal(retryResult.session.status, 'active');

  const timeoutClock = createFakeClock('2026-03-14T12:00:00.000Z');
  const timeoutDeps = createGuestDependencies(timeoutClock, {
    afterGuestStartFailure() {
      timeoutClock.advanceByMilliseconds(6000);
    },
    initialGameStartFailuresRemaining: 1
  });
  assert.throws(
    () => timeoutDeps.guestStartFlowService.startGuestPlay({
      mode: 'casual'
    }),
    /safe retry state in time/u
  );

  const retryFailureClock = createFakeClock('2026-03-14T12:00:00.000Z');
  const retryFailureDeps = createGuestDependencies(retryFailureClock, {
    initialGameStartFailuresRemaining: 1,
    retryGameStartFailuresRemaining: 1
  });
  const pendingRetry = retryFailureDeps.guestStartFlowService.startGuestPlay({
    mode: 'practice'
  });
  assert.throws(
    () => retryFailureDeps.guestStartFlowService.retryGuestPlay({
      guestSessionId: pendingRetry.session.guestSessionId
    }),
    /could not be started again/u
  );
  assert.equal(
    retryFailureDeps.guestSessionManager.findSession(pendingRetry.session.guestSessionId).status,
    'terminated'
  );
});
