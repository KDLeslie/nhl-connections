/* Purpose: Close remaining coverage branches across registration stack and server bootstrap helpers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { ApiError, errorHandler } from '../../src/api/error-handler.js';
import { createRegistrationRouter } from '../../src/api/routes/registration.routes.js';
import { createApp, runCliEntry } from '../../src/api/server.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createPlayerAccountModel } from '../../src/models/player-account.js';
import { createPlayerCompetitiveProfileModel } from '../../src/models/player-competitive-profile.js';
import { createRegistrationMetrics } from '../../src/observability/registration-metrics.js';
import { createSecurityEventLogger } from '../../src/observability/security-events.js';
import { createRegistrationCreateService } from '../../src/services/registration-create-service.js';
import { formatRetryAfterHuman } from '../../src/services/registration-throttle-service.js';
import { createRegistrationTransactionService } from '../../src/services/registration-transaction-service.js';
import { createRegistrationValidationService } from '../../src/services/registration-validation-service.js';
import { validateRegistrationInput } from '../../src/validation/registration-validator.js';
import { postRegistration, startTestServer } from '../helpers/http.js';

test('registration validator reports missing email when omitted', () => {
  const result = validateRegistrationInput({
    password: 'StrongPass1',
    username: 'player'
  });

  assert.equal(result.isValid, false);
  assert.equal(
    result.fieldErrors.some(
      (fieldError) =>
        fieldError.field === 'email' && fieldError.reason === 'missing_required_field'
    ),
    true
  );
});

test('registration metrics snapshot returns minute-keyed count clones', () => {
  const metrics = createRegistrationMetrics();
  const minute = new Date('2026-04-09T12:34:40.000Z');

  metrics.recordSuccessfulRegistration(minute);
  const snapshot = metrics.snapshot();

  assert.equal(Array.isArray(snapshot), true);
  assert.equal(snapshot.length, 1);
  assert.equal(snapshot[0].minute, '2026-04-09T12:34:00.000Z');
  assert.equal(snapshot[0].counts['registration_success:all'], 1);

  snapshot[0].counts['registration_success:all'] = 99;
  assert.equal(metrics.getBucket(minute)['registration_success:all'], 1);
});

test('security event logger reset clears recorded events', () => {
  const logger = createSecurityEventLogger();

  logger.record({
    eventType: 'validation_failed',
    identityKey: 'player::player@example.com',
    occurredAt: '2026-04-09T12:00:00.000Z'
  });
  assert.equal(logger.listEvents().length, 1);

  logger.reset();
  assert.deepEqual(logger.listEvents(), []);
});

test('player account model finds by canonical email for existing rows', () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });

  try {
    const model = createPlayerAccountModel({ db });
    model.create({
      accountId: 'account-email-hit',
      createdAt: '2026-04-09T12:00:00.000Z',
      creationSource: 'self_registration',
      emailCanonical: 'player@example.com',
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      username: 'player'
    });

    const found = model.findByEmailCanonical('player@example.com');
    assert.equal(found?.accountId, 'account-email-hit');
  } finally {
    db.close();
  }
});

test('player competitive profile model stores true match-history flag', () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });

  try {
    const accountModel = createPlayerAccountModel({ db });
    const model = createPlayerCompetitiveProfileModel({ db });
    accountModel.create({
      accountId: 'account-profile-true',
      createdAt: '2026-04-09T12:00:00.000Z',
      creationSource: 'self_registration',
      emailCanonical: 'profile-true@example.com',
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      username: 'profile-true'
    });
    model.create({
      accountId: 'account-profile-true',
      eloRating: 1000,
      initializedAt: '2026-04-09T12:00:00.000Z',
      matchHistoryEnabled: true,
      profileId: 'profile-true'
    });

    const found = model.findByAccountId('account-profile-true');
    assert.equal(found?.matchHistoryEnabled, true);
  } finally {
    db.close();
  }
});

test('normalizeRegistrationInput defaults username and password for non-string payload values', () => {
  const result = validateRegistrationInput({
    email: 'player@example.com',
    password: 12345,
    username: null
  });

  assert.equal(result.input.username, '');
  assert.equal(result.input.password, '');
});

test('formatRetryAfterHuman handles seconds-only retry windows', () => {
  assert.equal(formatRetryAfterHuman(5), 'Try again in 5 seconds.');
});

test('registration validation service raises duplicate username error', () => {
  const service = createRegistrationValidationService({
    playerAccountModel: {
      findByIdentity() {
        return {
          byEmail: null,
          byUsername: { accountId: 'taken' }
        };
      }
    }
  });

  assert.throws(
    () =>
      service.assertIdentityAvailable({
        emailCanonical: 'new@example.com',
        username: 'taken-user'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'duplicate_username'
  );
});

test('registration transaction service emits duplicate-email conflict errors', () => {
  const service = createRegistrationTransactionService({
    authTotpConfig: {
      digits: 6,
      periodSeconds: 30,
      verificationWindowSteps: 1
    },
    clock: {
      now() {
        return new Date('2026-04-09T12:00:00.000Z');
      }
    },
    db: {
      prepare() {
        return {
          run() {}
        };
      },
      transaction(callback) {
        return (registration) => callback(registration);
      }
    },
    mfaTotpSetupModel: {
      findById() {
        return null;
      },
      updateStatus() {}
    },
    playerAccountModel: {
      findById() {
        return null;
      },
      findByIdentity() {
        return {
          byEmail: { accountId: 'existing-email' },
          byUsername: null
        };
      }
    },
    playerCompetitiveProfileModel: {
      create() {
        return null;
      },
      findByAccountId() {
        return null;
      }
    },
    registrationIdempotencyModel: {
      create() {},
      findRecentByFingerprint() {
        return null;
      }
    },
    totpSecretSealer: {
      unsealSecret() {
        return 'SECRET';
      }
    }
  });

  assert.throws(
    () =>
      service.create({
        currentRole: 'guest_user',
        fingerprint: 'dup-email',
        input: {
          emailCanonical: 'player@example.com',
          username: 'player'
        },
        passwordHash: 'hash'
      }),
    (error) => error instanceof ApiError && error.errorCode === 'duplicate_email'
  );
});

test('registration create service handles replay return from transactional create and duplicate-race fallback', async () => {
  const service = createRegistrationCreateService({
    clock: {
      now() {
        return new Date('2026-04-09T12:00:00.000Z');
      }
    },
    hashPasswordImplementation: async () => 'hash',
    metricCollector: {
      recordIdempotentSuppression() {},
      recordSuccessfulRegistration() {}
    },
    playerAccountModel: {
      findById() {
        return null;
      },
      findByIdentity() {
        return {
          byEmail: null,
          byUsername: null
        };
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId() {
        return null;
      }
    },
    registrationIdempotencyModel: {
      findRecentByFingerprint() {
        return null;
      }
    },
    registrationTransactionService: {
      create() {
        return {
          account: {
            accountId: 'account-replay-path',
            emailCanonical: 'player@example.com',
            username: 'player'
          },
          isReplay: true,
          profile: {
            accountId: 'account-replay-path',
            eloRating: 1000,
            matchHistoryEnabled: true
          }
        };
      }
    },
    securityEventLogger: {
      record() {}
    }
  });

  const replayResult = await service.register({
    currentRole: 'guest_user',
    fingerprint: 'fresh-fingerprint',
    input: {
      emailCanonical: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    }
  });
  assert.equal(replayResult.isReplay, true);

  assert.throws(
    () =>
      service.resolveDuplicateAfterRace({
        fingerprint: 'fresh-fingerprint',
        input: {
          emailCanonical: 'player@example.com',
          username: 'player'
        }
      }),
    (error) => error instanceof ApiError && error.errorCode === 'validation_failed'
  );
});

test('registration routes use errorCode fallback category when no fieldErrors are provided', async () => {
  const categories = [];
  const logger = createSecurityEventLogger();
  const router = createRegistrationRouter({
    clock: {
      now() {
        return new Date('2026-04-09T12:00:00.000Z');
      }
    },
    metricCollector: createRegistrationMetrics(),
    registrationCreateService: {
      findReplay() {
        return null;
      },
      async register() {
        throw new ApiError({
          status: 400,
          errorCode: 'custom_invalid',
          message: 'Custom invalid.'
        });
      }
    },
    registrationThrottleService: {
      assertNotThrottled() {},
      recordFailedAttempt(_identity, nextCategories) {
        categories.push([...nextCategories]);
        return null;
      }
    },
    registrationValidationService: {
      assertIdentityAvailable() {}
    },
    securityEventLogger: logger
  });

  const app = express();
  app.use(express.json());
  app.use('/api/players', router);
  app.use(errorHandler);

  const server = await startTestServer(app);
  try {
    const response = await postRegistration(server.baseUrl, {
      email: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.errorCode, 'custom_invalid');
    assert.deepEqual(categories, [['custom_invalid']]);
  } finally {
    await server.close();
  }
});

test('server turn-duration resolver falls back for negative configured values', () => {
  const app = createApp({ databasePath: ':memory:' });

  try {
    const matchRuntimeService = app.locals.validationContext.services.matchRuntimeService;
    const turnTimerService = app.locals.validationContext.services.turnTimerService;
    const originalGetMatch = matchRuntimeService.getMatch;

    matchRuntimeService.getMatch = () => ({ turnTimerSeconds: -3 });
    const timer = turnTimerService.setTurnTimer({
      matchId: 'match-negative-duration',
      startedAt: '2026-04-09T12:00:00.000Z',
      turnId: 'turn-negative-duration'
    });

    assert.equal(Date.parse(timer.expiresAt) - Date.parse(timer.startedAt), 30_000);
    matchRuntimeService.getMatch = originalGetMatch;
  } finally {
    app.locals.registrationContext.db.close();
  }
});

test('runCliEntry invokes starter when argv path matches filename', () => {
  assert.equal(
    runCliEntry({
      argvPath: '/tmp/entry.js',
      filename: '/tmp/entry.js',
      starter() {
        return 'started';
      }
    }),
    'started'
  );
});
