/* Purpose: Close secure-login unit coverage gaps across controllers, models, and service edge branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../../src/api/auth/controller.js';
import { getAuthTotpConfig } from '../../src/config/authTotp.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createMockRequest, createMockResponse } from '../helpers/mock-http.js';
import { createAuthenticatedSessionModel } from '../../src/models/auth/AuthenticatedSession.js';
import { createAuthenticationAttemptModel } from '../../src/models/auth/AuthenticationAttempt.js';
import { createMfaChallengeModel } from '../../src/models/auth/MfaChallenge.js';
import { createProfileLoadResult } from '../../src/models/auth/ProfileLoadResult.js';
import { createRegisteredPlayerAccountModel } from '../../src/models/auth/RegisteredPlayerAccount.js';
import { createAuthOperationalEventLogger } from '../../src/services/auth/AuthOperationalEventLogger.js';
import { createLockoutPolicyService } from '../../src/services/auth/LockoutPolicyService.js';
import { createLoginService } from '../../src/services/auth/LoginService.js';
import { createMfaVerificationService } from '../../src/services/auth/MfaVerificationService.js';
import { createSessionReplacementService } from '../../src/services/auth/SessionReplacementService.js';
import { createTotpSecretSealer } from '../../src/security/totpSecretSealer.js';
import { ApiError, toErrorResponse } from '../../src/api/error-handler.js';

function createResponse() {
  return createMockResponse();
}

async function finishResponse(response, callback) {
  await new Promise((resolve, reject) => {
    response.on('finish', resolve);
    response.on('error', reject);
    callback();
  });
}

test('auth controller covers invalid request, gameplay access, and logout error branches', async () => {
  const controller = createAuthController({
    loginService: {
      async login() {
        throw new Error('unused');
      },
      async loginWithRememberMeToken() {
        throw new Error('unused');
      },
      logout() {
        throw new Error('logout failure');
      }
    },
    mfaVerificationService: {
      async verifyChallenge() {
        throw new Error('unused');
      }
    }
  });

  const nextErrors = [];
  await controller.login(
    createMockRequest({ body: {}, method: 'POST', url: '/api/auth/login' }),
    createResponse(),
    (error) => nextErrors.push(error)
  );
  await controller.verifyMfa(
    createMockRequest({ body: {}, method: 'POST', url: '/api/auth/login/mfa/verify' }),
    createResponse(),
    (error) => nextErrors.push(error)
  );
  await controller.logout(
    createMockRequest({
      headers: { 'x-session-id': 'session-1' },
      method: 'POST',
      url: '/api/auth/logout'
    }),
    createResponse(),
    (error) => nextErrors.push(error)
  );

  assert.equal(nextErrors.length, 3);
  assert.equal(toErrorResponse(nextErrors[0]).body.errorCode, 'AUTH_REQUEST_INVALID');
  assert.equal(toErrorResponse(nextErrors[1]).body.errorCode, 'AUTH_REQUEST_INVALID');
  assert.equal(nextErrors[2] instanceof Error, true);

  const gameplayResponse = createResponse();
  await finishResponse(gameplayResponse, () => {
    controller.gameplayAccess(
      {
        authenticatedSession: {
          role: 'registered_user',
          sessionId: 'session-1'
        }
      },
      gameplayResponse
    );
  });
  assert.deepEqual(gameplayResponse._getJSONData(), {
    access: 'granted',
    role: 'registered_user',
    sessionId: 'session-1'
  });
});

test('auth models cover empty lookups and list/update branches', () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });

  try {
    db.prepare(`
      INSERT INTO player_accounts (
        account_id,
        username,
        email_canonical,
        password_hash,
        role,
        status,
        created_at,
        creation_source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'account-model',
      'model-user',
      'model@example.com',
      'hash',
      'registered_user',
      'active',
      '2026-03-14T12:00:00.000Z',
      'seeded_test'
    );

    const accountModel = createRegisteredPlayerAccountModel({ db });
    const sessionModel = createAuthenticatedSessionModel({ db });
    const attemptModel = createAuthenticationAttemptModel({ db });
    const challengeModel = createMfaChallengeModel({ db });

    assert.equal(accountModel.findByEmailCanonical('missing@example.com'), null);
    const unhydratedSecurityAccount = accountModel.findById('account-model');
    assert.equal(unhydratedSecurityAccount.accountId, 'account-model');
    assert.equal(unhydratedSecurityAccount.consecutiveFailedCount, 0);
    assert.equal(unhydratedSecurityAccount.lockoutUntil, null);
    assert.equal(unhydratedSecurityAccount.mfaCodeHash, null);
    assert.equal(unhydratedSecurityAccount.mfaEnabled, false);
    assert.equal(unhydratedSecurityAccount.securityUpdatedAt, '2026-03-14T12:00:00.000Z');
    assert.equal(unhydratedSecurityAccount.status, 'active');
    accountModel.create({
      accountId: 'account-defaults',
      createdAt: '2026-03-14T12:00:00.000Z',
      emailCanonical: 'defaults@example.com',
      passwordHash: 'hash',
      updatedAt: '2026-03-14T12:00:00.000Z',
      username: 'defaults-user'
    });
    const createdWithoutUpdatedAt = accountModel.create({
      accountId: 'account-created-at-fallback',
      createdAt: '2026-03-14T12:05:00.000Z',
      emailCanonical: 'created-at@example.com',
      passwordHash: 'hash',
      username: 'created-at-user'
    });
    assert.equal(createdWithoutUpdatedAt.securityUpdatedAt, '2026-03-14T12:05:00.000Z');
    const account = accountModel.upsertSecurityState({
      accountId: 'account-model',
      accountStatus: 'active',
      consecutiveFailedCount: 1,
      lockoutUntil: null,
      mfaCodeHash: null,
      mfaEnabled: false,
      updatedAt: '2026-03-14T12:00:00.000Z'
    });
    assert.equal(account.mfaEnabled, false);

    assert.equal(sessionModel.findByRememberMeTokenHash('missing'), null);
    sessionModel.create({
      accountId: 'account-model',
      createdAt: '2026-03-14T12:00:00.000Z',
      lastAuthenticatedAt: '2026-03-14T12:00:00.000Z',
      rememberMe: false,
      role: 'registered_user',
      sessionId: 'session-model',
      status: 'active',
      updatedAt: '2026-03-14T12:00:00.000Z'
    });
    assert.equal(sessionModel.listByAccountId('account-model').length, 1);
    sessionModel.clearRememberTokensForAccount({
      accountId: 'account-model',
      updatedAt: '2026-03-14T12:00:00.000Z'
    });
    sessionModel.update({
      rememberMeExpiresAt: null,
      rememberMeTokenHash: null,
      sessionId: 'session-model',
      status: 'terminated',
      supersededBySessionId: null,
      terminatedAt: '2026-03-14T12:00:00.000Z',
      terminationReason: 'explicit_logout',
      updatedAt: '2026-03-14T12:00:00.000Z'
    });
    assert.equal(sessionModel.findById('session-model').status, 'terminated');
    sessionModel.update({
      lastAuthenticatedAt: '2026-03-14T12:05:00.000Z',
      rememberMeExpiresAt: null,
      rememberMeTokenHash: null,
      sessionId: 'session-model',
      status: 'active',
      supersededBySessionId: null,
      terminatedAt: null,
      terminationReason: null,
      updatedAt: '2026-03-14T12:05:00.000Z'
    });
    assert.equal(sessionModel.findById('session-model').lastAuthenticatedAt, '2026-03-14T12:05:00.000Z');
    sessionModel.update({
      rememberMeExpiresAt: null,
      rememberMeTokenHash: null,
      sessionId: 'session-model',
      status: 'active',
      supersededBySessionId: null,
      terminatedAt: null,
      terminationReason: null,
      updatedAt: '2026-03-14T12:06:00.000Z'
    });
    assert.equal(sessionModel.findById('session-model').lastAuthenticatedAt, '2026-03-14T12:06:00.000Z');

    assert.equal(attemptModel.getLatestForAccount('missing'), null);
    assert.deepEqual(attemptModel.listByAccountId('missing'), []);
    attemptModel.create({
      accountId: 'account-model',
      attemptId: 'attempt-1',
      attemptedAt: '2026-03-14T12:00:00.000Z',
      consecutiveFailedCount: 1,
      lockoutTriggered: false,
      result: 'invalid_credentials'
    });
    attemptModel.create({
      accountId: 'account-model',
      attemptId: 'attempt-2',
      attemptedAt: '2026-03-14T12:01:00.000Z',
      consecutiveFailedCount: 2,
      lockoutTriggered: true,
      result: 'locked'
    });
    assert.equal(attemptModel.getLatestForAccount('account-model').result, 'locked');
    assert.equal(attemptModel.listByAccountId('account-model')[1].lockoutTriggered, true);
    attemptModel.create({
      accountId: 'account-model',
      attemptId: 'attempt-3',
      attemptedAt: '2026-03-14T12:02:00.000Z',
      consecutiveFailedCount: 3,
      lockoutTriggered: false,
      result: 'invalid_credentials'
    });
    attemptModel.create({
      accountId: 'account-model',
      attemptId: 'attempt-4',
      attemptedAt: '2026-03-14T12:02:00.000Z',
      consecutiveFailedCount: 4,
      lockoutTriggered: true,
      result: 'locked'
    });
    assert.equal(attemptModel.getLatestForAccount('account-model').attemptId, 'attempt-4');
    assert.deepEqual(
      attemptModel.listByAccountId('account-model')
        .slice(-2)
        .map((attempt) => attempt.attemptId),
      ['attempt-3', 'attempt-4']
    );

    assert.equal(challengeModel.findById('missing'), null);
    challengeModel.create({
      accountId: 'account-model',
      attemptCount: 0,
      challengeId: 'challenge-1',
      codeHash: '246810',
      expiresAt: '2026-03-14T12:10:00.000Z',
      issuedAt: '2026-03-14T12:00:00.000Z',
      rememberMe: true,
      status: 'pending'
    });
    challengeModel.update({
      attemptCount: 1,
      challengeId: 'challenge-1',
      status: 'expired'
    });
    assert.equal(challengeModel.findById('challenge-1').status, 'expired');

    assert.equal(
      createProfileLoadResult({
        accountId: 'account-model',
        requiredFieldGroups: {
          elo: false,
          identity: true,
          progress: true
        },
        retrievedAt: '2026-03-14T12:00:00.000Z'
      }).status,
      'partial'
    );
  } finally {
    db.close();
  }
});

test('session replacement service covers no-session and deny-new policy branches', () => {
  const logger = createAuthOperationalEventLogger();
  const noSessionService = createSessionReplacementService({
    authenticatedSessionModel: {
      findActiveByAccountId() {
        return null;
      }
    },
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    logger,
    policy: {
      concurrentSessionPolicy: 'replace_previous'
    }
  });

  assert.deepEqual(
    noSessionService.replaceExistingSession({
      accountId: 'account-1',
      newSessionId: 'new-session'
    }),
    {
      previousSessionTerminated: false
    }
  );

  const denyNewService = createSessionReplacementService({
    authenticatedSessionModel: {
      findActiveByAccountId() {
        return {
          sessionId: 'active-session',
          updatedAt: '2026-03-14T12:00:00.000Z'
        };
      }
    },
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    logger,
    policy: {
      concurrentSessionPolicy: 'deny_new'
    }
  });

  assert.throws(
    () =>
      denyNewService.replaceExistingSession({
        accountId: 'account-1',
        newSessionId: 'new-session'
      }),
    (error) => error instanceof ApiError && error.status === 409
  );
});

test('login service covers missing-account, locked-account, remember-me profile denial, and missing logout session branches', async () => {
  const clock = {
    now: () => new Date('2026-03-14T12:00:00.000Z')
  };
  const sessionUpdates = [];
  const loginService = createLoginService({
    authenticatedSessionModel: {
      clearRememberTokensForAccount() {},
      create() {
        return {
          accountId: 'account-1',
          role: 'registered_user',
          sessionId: 'session-1',
          status: 'active'
        };
      },
      findById() {
        return null;
      },
      findByRememberMeTokenHash() {
        return {
          accountId: 'account-1',
          rememberMeExpiresAt: '2026-03-15T12:00:00.000Z',
          rememberMeTokenHash: 'hash',
          role: 'registered_user',
          sessionId: 'session-remember',
          status: 'active'
        };
      },
      update(session) {
        sessionUpdates.push(session);
        return session;
      }
    },
    clock,
    lockoutPolicyService: {
      clearFailures() {},
      getLockoutRemainingSeconds() {
        return 900;
      },
      isLocked(account) {
        return account.locked === true;
      },
      recordInvalidCredentials() {
        return {
          lockoutTriggered: false,
          remainingAttemptsBeforeLockout: 9
        };
      }
    },
    logger: createAuthOperationalEventLogger(),
    mfaChallengeModel: {
      create() {
        return {
          challengeId: 'challenge-1'
        };
      }
    },
    policy: {
      lockoutDurationMinutes: 15,
      mfaChallengeLifetimeMinutes: 10,
      rememberMeLifetimeDays: 30
    },
    profileCompletenessService: {
      loadProfile() {
        return {
          missingFields: ['progress'],
          requiredFieldGroups: {
            elo: true,
            identity: true,
            progress: false
          },
          status: 'partial'
        };
      }
    },
    registeredPlayerAccountModel: {
      findByEmailCanonical(emailCanonical) {
        if (emailCanonical === 'locked@example.com') {
          return {
            accountId: 'account-locked',
            locked: true,
            mfaEnabled: false,
            passwordHash: 'hash'
          };
        }

        return null;
      },
      findById() {
        return {
          accountId: 'account-1',
          emailCanonical: 'remember@example.com',
          username: 'remember-user'
        };
      }
    },
    roleAccessService: {
      getLoginRole() {
        return 'registered_user';
      }
    },
    sessionReplacementService: {
      replaceExistingSession() {
        return {
          previousSessionTerminated: false
        };
      }
    },
    verifyPasswordImplementation: async () => false
  });

  await assert.rejects(
    () => loginService.login({ emailCanonical: 'missing@example.com', password: 'x', rememberMe: false }),
    (error) => error instanceof ApiError && error.errorCode === 'INVALID_CREDENTIALS'
  );
  await assert.rejects(
    () => loginService.login({ emailCanonical: 'locked@example.com', password: 'x', rememberMe: false }),
    (error) => error instanceof ApiError && error.errorCode === 'ACCOUNT_LOCKED'
  );
  await assert.rejects(
    () => loginService.loginWithRememberMeToken({ rememberMeToken: 'token' }),
    (error) => error instanceof ApiError && error.errorCode === 'PROFILE_UNAVAILABLE'
  );
  assert.equal(sessionUpdates.length > 0, true);
  assert.doesNotThrow(() => loginService.logout({ sessionId: 'missing-session' }));

  const defaultVerifyLoginService = createLoginService({
    authenticatedSessionModel: {
      clearRememberTokensForAccount() {},
      create(session) {
        return {
          ...session,
          role: 'registered_user'
        };
      },
      findById() {
        return {
          accountId: 'account-1',
          role: 'registered_user',
          sessionId: 'session-default',
          status: 'active'
        };
      },
      findByRememberMeTokenHash() {
        return {
          accountId: 'account-1',
          rememberMeExpiresAt: null,
          rememberMeTokenHash: 'hash',
          role: 'registered_user',
          sessionId: 'session-invalid',
          status: 'terminated'
        };
      },
      update(session) {
        sessionUpdates.push(session);
        return session;
      }
    },
    clock,
    lockoutPolicyService: {
      clearFailures() {},
      getLockoutRemainingSeconds() {
        return 0;
      },
      isLocked() {
        return false;
      },
      recordInvalidCredentials() {
        return {
          lockoutTriggered: false,
          remainingAttemptsBeforeLockout: 9
        };
      }
    },
    logger: createAuthOperationalEventLogger(),
    mfaChallengeModel: {
      create() {
        return {
          challengeId: 'challenge-default'
        };
      }
    },
    policy: {
      lockoutDurationMinutes: 15,
      mfaChallengeLifetimeMinutes: 10,
      rememberMeLifetimeDays: 30
    },
    profileCompletenessService: {
      loadProfile() {
        return {
          missingFields: [],
          requiredFieldGroups: {
            elo: true,
            identity: true,
            progress: true
          },
          status: 'complete'
        };
      }
    },
    registeredPlayerAccountModel: {
      findByEmailCanonical() {
        return {
          accountId: 'account-default',
          mfaEnabled: false,
          passwordHash: 'plain',
          username: 'default-user'
        };
      },
      findById() {
        return {
          accountId: 'account-default',
          emailCanonical: 'default@example.com',
          username: 'default-user'
        };
      }
    },
    roleAccessService: {
      getLoginRole() {
        return 'registered_user';
      }
    },
    sessionReplacementService: {
      replaceExistingSession() {
        return {
          previousSessionTerminated: false
        };
      }
    }
  });

  await assert.rejects(
    () => defaultVerifyLoginService.loginWithRememberMeToken({ rememberMeToken: 'invalid-token' }),
    (error) => error instanceof ApiError && error.errorCode === 'REMEMBER_ME_REAUTH_REQUIRED'
  );
  const defaultLoginResult = await defaultVerifyLoginService.login({
      emailCanonical: 'default@example.com',
      password: 'plain',
      rememberMe: false
    });
  assert.equal(defaultLoginResult.accountId, 'account-default');
  assert.equal(defaultLoginResult.previousSessionTerminated, false);
  assert.equal(defaultLoginResult.role, 'registered_user');
  assert.equal(defaultLoginResult.username, 'default-user');
  assert.equal(defaultLoginResult.sessionStatus, 'active');
});

test('lockout policy covers missing lockout timestamps and immediate lockout triggering', () => {
  const securityUpdates = [];
  const attempts = [];
  const { clearFailures, getLockoutRemainingSeconds, recordInvalidCredentials } =
    createLockoutPolicyService({
      authenticationAttemptModel: {
        create(attempt) {
          attempts.push(attempt);
        }
      },
      clock: {
        now: () => new Date('2026-03-14T12:00:00.000Z')
      },
      policy: {
        lockoutDurationMinutes: 15,
        lockoutThreshold: 1
      },
      registeredPlayerAccountModel: {
        upsertSecurityState(state) {
          securityUpdates.push(state);
        }
      }
    });

  clearFailures({
    accountId: 'account-1',
    mfaCodeHash: null,
    mfaEnabled: false
  });
  assert.equal(getLockoutRemainingSeconds({}), 0);
  assert.equal(
    recordInvalidCredentials({
      accountId: 'account-1',
      mfaCodeHash: null,
      mfaEnabled: false
    }).lockoutTriggered,
    true
  );
  assert.equal(securityUpdates.length, 2);
  assert.equal(attempts.length, 2);
});

test('mfa verification service covers missing, expired, terminal-failure, and success branches', async () => {
  const logger = createAuthOperationalEventLogger();
  const expiredUpdates = [];
  const challengeStore = new Map([
    [
      'expired-challenge',
      {
        accountId: 'account-1',
        attemptCount: 0,
        challengeId: 'expired-challenge',
        codeHash: '246810',
        expiresAt: '2026-03-14T11:59:00.000Z',
        rememberMe: false,
        status: 'pending'
      }
    ],
    [
      'terminal-challenge',
      {
        accountId: 'account-1',
        attemptCount: 4,
        challengeId: 'terminal-challenge',
        codeHash: '246810',
        expiresAt: '2026-03-14T12:10:00.000Z',
        rememberMe: false,
        status: 'pending'
      }
    ],
    [
      'success-challenge',
      {
        accountId: 'account-1',
        attemptCount: 0,
        challengeId: 'success-challenge',
        codeHash: '246810',
        expiresAt: '2026-03-14T12:10:00.000Z',
        rememberMe: true,
        status: 'pending'
      }
    ]
  ]);
  const mfaService = createMfaVerificationService({
    authTotpConfig: getAuthTotpConfig(),
    clock: {
      now: () => new Date('2026-03-14T12:00:00.000Z')
    },
    loginService: {
      async completeAuthenticatedLogin({ account, rememberMe }) {
        return {
          accountId: account.accountId,
          rememberMe
        };
      }
    },
    logger,
    mfaChallengeModel: {
      findById(challengeId) {
        return challengeStore.get(challengeId) ?? null;
      },
      update(challenge) {
        expiredUpdates.push(challenge);
        challengeStore.set(challenge.challengeId, challenge);
        return challenge;
      }
    },
    policy: {
      mfaChallengeFailureLimit: 5
    },
    registeredPlayerAccountModel: {
      findById() {
        return {
          accountId: 'account-1'
        };
      }
    },
    totpSecretSealer: createTotpSecretSealer({
      encryptionKey: getAuthTotpConfig().encryptionKey
    })
  });

  await assert.rejects(
    () => mfaService.verifyChallenge({ mfaChallengeId: 'missing', oneTimeCode: '246810' }),
    (error) => error instanceof ApiError && error.errorCode === 'MFA_CHALLENGE_EXPIRED'
  );
  await assert.rejects(
    () => mfaService.verifyChallenge({ mfaChallengeId: 'expired-challenge', oneTimeCode: '246810' }),
    (error) => error instanceof ApiError && error.errorCode === 'MFA_CHALLENGE_EXPIRED'
  );
  await assert.rejects(
    () => mfaService.verifyChallenge({ mfaChallengeId: 'terminal-challenge', oneTimeCode: 'bad-code' }),
    (error) => error instanceof ApiError && error.errorCode === 'MFA_CHALLENGE_EXPIRED'
  );
  await assert.deepEqual(
    await mfaService.verifyChallenge({ mfaChallengeId: 'success-challenge', oneTimeCode: '246810' }),
    {
      accountId: 'account-1',
      rememberMe: true
    }
  );
  assert.equal(expiredUpdates.length >= 3, true);
});
