/* Purpose: Cover secure-login policy, validation, logging, and pure-service edge cases. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthPolicy } from '../../src/config/authPolicy.js';
import { sanitizeAuthMetadata, createAuthOperationalEventLogger } from '../../src/services/auth/AuthOperationalEventLogger.js';
import { createProfileUnavailableDetails, validateLoginRequest, validateMfaVerifyRequest } from '../../src/api/auth/schemas.js';
import { createProfileLoadResult } from '../../src/models/auth/ProfileLoadResult.js';
import { createRoleAccessService } from '../../src/services/auth/RoleAccessService.js';
import { createSessionPresenceService } from '../../src/services/auth/sessionPresenceService.js';
import { createSessionValidityGuard } from '../../src/services/auth/SessionValidityGuard.js';
import { createProfileCompletenessService } from '../../src/services/auth/ProfileCompletenessService.js';
import { ApiError, toErrorResponse } from '../../src/api/error-handler.js';

test('auth policy parses environment overrides and falls back to defaults', () => {
  const previousEnvironment = { ...process.env };
  process.env.AUTH_CONCURRENT_SESSION_POLICY = 'deny_new';
  process.env.AUTH_LOCKOUT_DURATION_MINUTES = '20';
  process.env.AUTH_LOCKOUT_THRESHOLD = '12';
  process.env.AUTH_MFA_CHALLENGE_FAILURE_LIMIT = '6';
  process.env.AUTH_MFA_CHALLENGE_LIFETIME_MINUTES = '15';
  process.env.AUTH_REMEMBER_ME_LIFETIME_DAYS = '45';

  try {
    assert.deepEqual(getAuthPolicy(), {
      concurrentSessionPolicy: 'deny_new',
      lockoutDurationMinutes: 20,
      lockoutThreshold: 12,
      mfaChallengeFailureLimit: 6,
      mfaChallengeLifetimeMinutes: 15,
      profileRequiredGroups: ['identity', 'progress', 'elo'],
      rememberMeLifetimeDays: 45
    });
  } finally {
    process.env = previousEnvironment;
  }

  assert.equal(getAuthPolicy().concurrentSessionPolicy, 'replace_previous');
});

test('auth schemas validate missing fields and remember-me requests', () => {
  assert.equal(validateLoginRequest({}).isValid, false);
  assert.equal(validateLoginRequest(null).isValid, false);
  assert.deepEqual(validateLoginRequest({ rememberMeToken: 'token-1' }), {
    input: {
      rememberMeToken: 'token-1'
    },
    isValid: true,
    mode: 'remember_me'
  });
  assert.equal(validateMfaVerifyRequest({}).isValid, false);
  assert.equal(validateMfaVerifyRequest(null).isValid, false);
});

test('auth metadata redaction and event logging hide secrets', () => {
  assert.deepEqual(sanitizeAuthMetadata({
    nested: {
      password: 'secret',
      tokenValue: 'abc'
    },
    oneTimeCode: '246810'
  }), {
    nested: {
      password: '[REDACTED]',
      tokenValue: '[REDACTED]'
    },
    oneTimeCode: '[REDACTED]'
  });

  const logger = createAuthOperationalEventLogger();
  logger.record({
    accountId: 'account-1',
    eventType: 'login_failed',
    metadata: {
      password: 'secret'
    },
    occurredAt: '2026-03-14T12:00:00.000Z'
  });
  assert.deepEqual(logger.listEvents()[0].metadata, {
    password: '[REDACTED]'
  });
  logger.record({
    eventType: 'login_failed',
    occurredAt: '2026-03-14T12:00:00.000Z'
  });
  assert.deepEqual(logger.listEvents()[1], {
    accountId: null,
    eventType: 'login_failed',
    metadata: {},
    occurredAt: '2026-03-14T12:00:00.000Z',
    sessionId: null
  });
  logger.reset();
  assert.deepEqual(logger.listEvents(), []);
});

test('profile completeness service and error response helpers cover complete and partial profiles', () => {
  const service = createProfileCompletenessService({
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return accountId === 'complete'
          ? {
              eloRating: 1000,
              matchHistoryEnabled: true
            }
          : {
              eloRating: 1000,
              matchHistoryEnabled: true
            };
      }
    },
    testControls: {
      profileLoadModeByAccountId: {
        partial: 'missing_progress'
      }
    }
  });

  const complete = service.loadProfile({
    accountId: 'complete',
    emailCanonical: 'complete@example.com',
    username: 'complete-user'
  });
  const partial = service.loadProfile({
    accountId: 'partial',
    emailCanonical: 'partial@example.com',
    username: 'partial-user'
  });

  assert.equal(complete.status, 'complete');
  assert.equal(partial.status, 'partial');
  assert.deepEqual(
    createProfileUnavailableDetails(partial),
    {
      loginGranted: false,
      missingRequiredGroups: ['progress'],
      requiredFieldGroups: {
        elo: true,
        identity: true,
        progress: false
      },
      retryCondition: 'requires_full_profile_availability'
    }
  );
  assert.equal(
    createProfileLoadResult({
      accountId: 'manual',
      requiredFieldGroups: {
        elo: true,
        identity: true,
        progress: true
      },
      retrievedAt: '2026-03-14T12:00:00.000Z'
    }).status,
    'complete'
  );
});

test('role access and session validity guard reject missing, invalid, and wrong-role sessions', async () => {
  const roleAccessService = createRoleAccessService();
  assert.throws(
    () => roleAccessService.assertRegisteredUserSession(null),
    (error) => error instanceof ApiError && error.status === 401
  );
  assert.throws(
    () => roleAccessService.assertRegisteredUserSession({
      role: 'admin'
    }),
    (error) => error instanceof ApiError && error.status === 403
  );

  const sessionValidityGuard = createSessionValidityGuard({
    authenticatedSessionModel: {
      findById(sessionId) {
        if (sessionId === 'revoked') {
          return {
            role: 'registered_user',
            status: 'revoked'
          };
        }

        if (sessionId === 'superseded') {
          return {
            role: 'registered_user',
            status: 'terminated',
            supersededBySessionId: 'newer'
          };
        }

        if (sessionId === 'good') {
          return {
            role: 'registered_user',
            sessionId,
            status: 'active'
          };
        }

        return null;
      }
    },
    roleAccessService
  });

  const middleware = sessionValidityGuard.requireRegisteredGameplaySession();
  const missingError = await new Promise((resolve) => {
    middleware({ headers: {} }, {}, resolve);
  });
  assert.equal(toErrorResponse(missingError).body.errorCode, 'AUTHENTICATION_REQUIRED');

  const revokedError = await new Promise((resolve) => {
    middleware({ headers: { 'x-session-id': 'revoked' } }, {}, resolve);
  });
  assert.equal(toErrorResponse(revokedError).body.errorCode, 'SESSION_REVOKED');

  const supersededError = await new Promise((resolve) => {
    middleware({ headers: { 'x-session-id': 'superseded' } }, {}, resolve);
  });
  assert.equal(toErrorResponse(supersededError).body.errorCode, 'SESSION_SUPERSEDED');

  const request = {
    headers: { 'x-session-id': 'good' }
  };
  await new Promise((resolve, reject) => {
    middleware(request, {}, (error) => (error ? reject(error) : resolve(null)));
  });
  assert.equal(request.authenticatedSession.sessionId, 'good');
});

test('session presence service covers fallback timestamps, online windows, and heartbeat throttling', () => {
  let now = new Date('2026-03-15T18:05:00.000Z');
  const persistedSessions = [];
  const sessionPresenceService = createSessionPresenceService({
    authenticatedSessionModel: {
      update(session) {
        persistedSessions.push(session);
        return {
          ...session,
          persisted: true
        };
      }
    },
    clock: {
      now: () => now
    },
    heartbeatThrottleMilliseconds: 30 * 1000,
    onlineWindowMilliseconds: 5 * 60 * 1000
  });

  assert.equal(
    sessionPresenceService.getLastSeenAt({
      lastAuthenticatedAt: '2026-03-15T18:04:55.000Z',
      updatedAt: '2026-03-15T18:04:00.000Z'
    }),
    '2026-03-15T18:04:55.000Z'
  );
  assert.equal(
    sessionPresenceService.getLastSeenAt({
      createdAt: '2026-03-15T18:01:00.000Z',
      updatedAt: '2026-03-15T18:02:00.000Z'
    }),
    '2026-03-15T18:02:00.000Z'
  );
  assert.equal(
    sessionPresenceService.getLastSeenAt({
      createdAt: '2026-03-15T18:00:00.000Z'
    }),
    '2026-03-15T18:00:00.000Z'
  );
  assert.equal(sessionPresenceService.getLastSeenAt({}), null);

  assert.equal(sessionPresenceService.isOnlineSession(null), false);
  assert.equal(sessionPresenceService.isOnlineSession({
    sessionId: 'terminated-session',
    status: 'terminated'
  }), false);
  assert.equal(sessionPresenceService.isOnlineSession({
    sessionId: 'blank-last-seen',
    status: 'active',
    updatedAt: '   '
  }), true);
  assert.equal(sessionPresenceService.isOnlineSession({
    sessionId: 'recent-session',
    status: 'active',
    updatedAt: '2026-03-15T18:01:00.000Z'
  }), true);
  assert.equal(sessionPresenceService.isOnlineSession({
    sessionId: 'stale-session',
    status: 'active',
    updatedAt: '2026-03-15T17:59:59.000Z'
  }), false);

  assert.equal(sessionPresenceService.touchSession(null), null);
  const inactiveSession = {
    sessionId: 'inactive-session',
    status: 'terminated'
  };
  assert.equal(sessionPresenceService.touchSession(inactiveSession), inactiveSession);

  const missingSessionId = {
    status: 'active',
    updatedAt: '2026-03-15T18:04:00.000Z'
  };
  assert.equal(sessionPresenceService.touchSession(missingSessionId), missingSessionId);

  const throttledSession = {
    sessionId: 'throttled-session',
    status: 'active',
    lastAuthenticatedAt: '2026-03-15T18:04:45.000Z',
    updatedAt: '2026-03-15T18:04:45.000Z'
  };
  assert.equal(sessionPresenceService.touchSession(throttledSession), throttledSession);

  const staleSession = {
    createdAt: '2026-03-15T17:55:00.000Z',
    sessionId: 'stale-session-touch',
    status: 'active',
    updatedAt: 'not-a-date'
  };
  const refreshedSession = sessionPresenceService.touchSession(staleSession);
  assert.equal(refreshedSession.persisted, true);
  assert.equal(refreshedSession.lastAuthenticatedAt, '2026-03-15T18:05:00.000Z');
  assert.equal(refreshedSession.updatedAt, '2026-03-15T18:05:00.000Z');
  assert.equal(persistedSessions.length, 1);
  assert.equal(persistedSessions[0].sessionId, 'stale-session-touch');

  now = new Date('2026-03-15T18:06:00.000Z');
  const oldHeartbeatSession = {
    sessionId: 'old-heartbeat-session',
    status: 'active',
    lastAuthenticatedAt: '2026-03-15T18:05:00.000Z'
  };
  sessionPresenceService.touchSession(oldHeartbeatSession);
  assert.equal(persistedSessions.length, 2);
});
