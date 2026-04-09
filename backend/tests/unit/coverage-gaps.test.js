/* Purpose: Cover backend edge paths through standard node:test coverage assertions. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { ApiError, errorHandler } from '../../src/api/error-handler.js';
import { createRegistrationRouter } from '../../src/api/routes/registration.routes.js';
import {
  createApp,
  runCliEntry,
  startServer
} from '../../src/api/server.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createPlayerAccountModel } from '../../src/models/player-account.js';
import { createPlayerCompetitiveProfileModel } from '../../src/models/player-competitive-profile.js';
import { createRegistrationMetrics } from '../../src/observability/registration-metrics.js';
import { createSecurityEventLogger } from '../../src/observability/security-events.js';
import { createRegistrationCreateService } from '../../src/services/registration-create-service.js';
import {
  createRegistrationThrottleService,
  formatRetryAfterHuman
} from '../../src/services/registration-throttle-service.js';
import { createRegistrationTransactionService } from '../../src/services/registration-transaction-service.js';
import { createRegistrationValidationService } from '../../src/services/registration-validation-service.js';
import { validateRegistrationInput } from '../../src/validation/registration-validator.js';
import { postRegistration, startTestServer } from '../helpers/http.js';

const coverageFilePath = fileURLToPath(import.meta.url);
const coverageDir = path.dirname(coverageFilePath);

function createTempDatabasePath(name) {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'uc01-')), name);
}

function assertApiError(callback, expectedCode) {
  assert.throws(callback, (error) => {
    assert.equal(error instanceof ApiError, true);
    assert.equal(error.errorCode, expectedCode);
    return true;
  });
}

test('sqlite connection creates file-backed databases and runs migrations', () => {
  const databasePath = createTempDatabasePath('registration.sqlite');
  const db = createSqliteConnection({ databasePath });

  try {
    assert.equal(fs.existsSync(databasePath), true);
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => row.name);
    assert.ok(tables.includes('player_accounts'));
    assert.ok(tables.includes('player_competitive_profiles'));
    assert.equal(db.pragma('journal_mode', { simple: true }).toUpperCase(), 'WAL');
  } finally {
    db.close();
  }
});

test('player account and profile models return null for missing records and support false flags', () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });

  try {
    const accountModel = createPlayerAccountModel({ db });
    const profileModel = createPlayerCompetitiveProfileModel({ db });

    assert.equal(accountModel.findByEmailCanonical('missing@example.com'), null);
    assert.equal(accountModel.findById('missing-id'), null);
    assert.equal(accountModel.findByUsername('missing-user'), null);
    assert.deepEqual(accountModel.findByIdentity({
      username: 'missing-user',
      emailCanonical: 'missing@example.com'
    }), {
      byEmail: null,
      byUsername: null
    });

    accountModel.create({
      accountId: 'account-1',
      createdAt: '2026-03-13T12:00:00.000Z',
      creationSource: 'self_registration',
      emailCanonical: 'player@example.com',
      passwordHash: 'hash',
      role: 'registered_user',
      status: 'active',
      username: 'player-one'
    });

    profileModel.create({
      accountId: 'account-1',
      eloRating: 900,
      initializedAt: '2026-03-13T12:00:00.000Z',
      matchHistoryEnabled: false,
      profileId: 'profile-1'
    });

    assert.equal(profileModel.findByAccountId('missing-account'), null);
    assert.equal(profileModel.findByAccountId('account-1')?.matchHistoryEnabled, false);
  } finally {
    db.close();
  }
});

test('registration metrics expose empty buckets and snapshots', () => {
  const metrics = createRegistrationMetrics();
  const minute = new Date('2026-03-13T12:00:00.000Z');

  assert.deepEqual(metrics.getBucket(minute), {});
  assert.deepEqual(metrics.snapshot(), []);

  metrics.recordSuccessfulRegistration(minute);
  assert.deepEqual(metrics.snapshot(), [
    {
      counts: {
        'registration_success:all': 1
      },
      minute: '2026-03-13T12:00:00.000Z'
    }
  ]);
});

test('security event logger sanitizes arrays and can reset recorded events', () => {
  const logger = createSecurityEventLogger();

  logger.record({
    eventType: 'demo',
    identityKey: 'demo::example.com',
    metadata: {
      attempts: [
        { passwordValue: 'secret' },
        { nested: { secretCode: 'hidden' } }
      ]
    },
    occurredAt: '2026-03-13T12:00:00.000Z'
  });

  assert.deepEqual(logger.listEvents()[0].metadata, {
    attempts: [
      { passwordValue: '[REDACTED]' },
      { nested: { secretCode: '[REDACTED]' } }
    ]
  });

  logger.reset();
  assert.deepEqual(logger.listEvents(), []);

  logger.record({
    eventType: 'empty',
    identityKey: 'demo::example.com',
    occurredAt: '2026-03-13T12:00:00.000Z'
  });
  assert.deepEqual(logger.listEvents()[0].metadata, {});
});

test('registration validation service covers available and duplicate states', () => {
  const service = createRegistrationValidationService({
    playerAccountModel: {
      findByIdentity(input) {
        if (input.username === 'taken-user') {
          return {
            byEmail: null,
            byUsername: { accountId: '1' }
          };
        }

        return {
          byEmail: null,
          byUsername: null
        };
      }
    }
  });

  service.assertIdentityAvailable({
    emailCanonical: 'open@example.com',
    username: 'open-user'
  });

  assertApiError(
    () => service.assertIdentityAvailable({
      emailCanonical: 'open@example.com',
      username: 'taken-user'
    }),
    'duplicate_username'
  );

  const duplicateEmailService = createRegistrationValidationService({
    playerAccountModel: {
      findByIdentity() {
        return {
          byEmail: { accountId: '2' },
          byUsername: null
        };
      }
    }
  });

  assertApiError(
    () => duplicateEmailService.assertIdentityAvailable({
      emailCanonical: 'taken@example.com',
      username: 'open-user'
    }),
    'duplicate_email'
  );

  const bothDuplicateService = createRegistrationValidationService({
    playerAccountModel: {
      findByIdentity() {
        return {
          byEmail: { accountId: '2' },
          byUsername: { accountId: '1' }
        };
      }
    }
  });

  assertApiError(
    () => bothDuplicateService.assertIdentityAvailable({
      emailCanonical: 'taken@example.com',
      username: 'taken-user'
    }),
    'validation_failed'
  );
});

test('registration validator reports missing required values for non-string payload fields', () => {
  const result = validateRegistrationInput({
    email: undefined,
    password: 1234,
    username: null
  });

  assert.equal(result.isValid, false);
  assert.deepEqual(
    result.fieldErrors.map((fieldError) => fieldError.reason),
    ['missing_required_field', 'missing_required_field', 'missing_required_field']
  );
});

test('registration create service covers replay hydration failures and duplicate race resolution', async () => {
  const metricCalls = [];
  const eventCalls = [];
  const service = createRegistrationCreateService({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    hashPasswordImplementation: async () => 'hash',
    metricCollector: {
      recordIdempotentSuppression(date) {
        metricCalls.push(['replay', date.toISOString()]);
      },
      recordSuccessfulRegistration(date) {
        metricCalls.push(['success', date.toISOString()]);
      }
    },
    playerAccountModel: {
      findById(accountId) {
        return accountId === 'existing'
          ? null
          : {
              accountId,
              emailCanonical: 'player@example.com',
              username: 'player'
            };
      },
      findByIdentity() {
        return {
          byEmail: { accountId: 'email' },
          byUsername: { accountId: 'user' }
        };
      }
    },
    playerCompetitiveProfileModel: {
      findByAccountId(accountId) {
        return accountId === 'existing'
          ? null
          : { accountId, eloRating: 1000, matchHistoryEnabled: true };
      }
    },
    registrationIdempotencyModel: {
      findRecentByFingerprint({ fingerprint }) {
        return fingerprint === 'stale' ? { accountId: 'existing' } : null;
      }
    },
    registrationTransactionService: {
      create() {
        return {
          account: {
            accountId: 'race',
            emailCanonical: 'player@example.com',
            username: 'player'
          },
          isReplay: true,
          profile: { eloRating: 1000, matchHistoryEnabled: true }
        };
      }
    },
    securityEventLogger: {
      record(event) {
        eventCalls.push(event.eventType);
      }
    }
  });

  assert.throws(() => service.findReplay('stale'), /Idempotency record exists/u);

  const registerReplay = await service.register({
    currentRole: 'guest_user',
    fingerprint: 'new',
    input: {
      emailCanonical: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    }
  });
  assert.equal(registerReplay.isReplay, true);
  assert.deepEqual(metricCalls, [['replay', '2026-03-13T12:00:00.000Z']]);
  assert.deepEqual(eventCalls, ['idempotent_suppressed']);

  const replayService = createRegistrationCreateService({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    metricCollector: {
      recordIdempotentSuppression() {},
      recordSuccessfulRegistration() {}
    },
    playerAccountModel: {
      findById() {
        return {
          accountId: 'account-1',
          emailCanonical: 'player@example.com',
          username: 'player'
        };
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
        return { accountId: 'account-1', eloRating: 1000, matchHistoryEnabled: true };
      }
    },
    registrationIdempotencyModel: {
      findRecentByFingerprint({ fingerprint }) {
        return fingerprint === 'replay' ? { accountId: 'account-1' } : null;
      }
    },
    registrationTransactionService: {
      create() {
        throw new Error('should not reach');
      }
    },
    securityEventLogger: {
      record() {}
    }
  });

  assert.equal(
    replayService.resolveDuplicateAfterRace({
      fingerprint: 'replay',
      input: { emailCanonical: 'player@example.com', username: 'player' }
    }).isReplay,
    true
  );

  assert.equal(
    (await replayService.register({
      currentRole: 'guest_user',
      fingerprint: 'replay',
      input: {
        emailCanonical: 'player@example.com',
        password: 'StrongPass1',
        username: 'player'
      }
    })).isReplay,
    true
  );

  assertApiError(
    () => replayService.resolveDuplicateAfterRace({
      fingerprint: 'miss',
      input: { emailCanonical: 'player@example.com', username: 'player' }
    }),
    'validation_failed'
  );

  const duplicateOnlyService = createRegistrationCreateService({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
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
          byEmail: { accountId: 'email-only' },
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
        throw new Error('unused');
      }
    },
    securityEventLogger: {
      record() {}
    }
  });

  assertApiError(
    () => duplicateOnlyService.resolveDuplicateAfterRace({
      fingerprint: 'none',
      input: { emailCanonical: 'player@example.com', username: 'player' }
    }),
    'duplicate_email'
  );

  const duplicateUsernameOnlyService = createRegistrationCreateService({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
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
          byUsername: { accountId: 'user-only' }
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
        throw new Error('unused');
      }
    },
    securityEventLogger: {
      record() {}
    }
  });

  assertApiError(
    () => duplicateUsernameOnlyService.resolveDuplicateAfterRace({
      fingerprint: 'none',
      input: { emailCanonical: 'player@example.com', username: 'player' }
    }),
    'duplicate_username'
  );
});

test('registration transaction service covers replay, duplicate conflict, and wrapped failures', () => {
  const db = createSqliteConnection({ databasePath: ':memory:' });
  const clock = { now: () => new Date('2026-03-13T12:00:00.000Z') };
  const accountModel = createPlayerAccountModel({ db });
  const profileModel = createPlayerCompetitiveProfileModel({ db });
  const idempotencyModel = {
    create() {},
    findRecentByFingerprint({ fingerprint }) {
      return fingerprint === 'replay' ? { accountId: 'existing-account' } : null;
    }
  };

  accountModel.create({
    accountId: 'existing-account',
    createdAt: '2026-03-13T12:00:00.000Z',
    creationSource: 'self_registration',
    emailCanonical: 'existing@example.com',
    passwordHash: 'hash',
    role: 'registered_user',
    status: 'active',
    username: 'existing-user'
  });
  profileModel.create({
    accountId: 'existing-account',
    eloRating: 1000,
    initializedAt: '2026-03-13T12:00:00.000Z',
    matchHistoryEnabled: true,
    profileId: 'profile-existing'
  });

  try {
    const transactionService = createRegistrationTransactionService({
      clock,
      db,
      playerAccountModel: accountModel,
      playerCompetitiveProfileModel: profileModel,
      registrationIdempotencyModel: idempotencyModel,
      testControls: {}
    });

    assert.equal(transactionService.create({
      currentRole: 'guest_user',
      fingerprint: 'replay',
      input: {
        emailCanonical: 'existing@example.com',
        username: 'existing-user'
      },
      passwordHash: 'hash'
    }).isReplay, true);

    assertApiError(
      () => transactionService.create({
        currentRole: 'guest_user',
        fingerprint: 'duplicate-user',
        input: {
          emailCanonical: 'another@example.com',
          username: 'existing-user'
        },
        passwordHash: 'hash'
      }),
      'duplicate_username'
    );

    assertApiError(
      () => transactionService.create({
        currentRole: 'guest_user',
        fingerprint: 'duplicate-email',
        input: {
          emailCanonical: 'existing@example.com',
          username: 'other-user'
        },
        passwordHash: 'hash'
      }),
      'duplicate_email'
    );

    assertApiError(
      () => transactionService.create({
        currentRole: 'guest_user',
        fingerprint: 'duplicate-both',
        input: {
          emailCanonical: 'existing@example.com',
          username: 'existing-user'
        },
        passwordHash: 'hash'
      }),
      'validation_failed'
    );

    const wrappedFailureService = createRegistrationTransactionService({
      clock,
      db,
      playerAccountModel: accountModel,
      playerCompetitiveProfileModel: profileModel,
      registrationIdempotencyModel: {
        create() {},
        findRecentByFingerprint() {
          return null;
        }
      },
      testControls: { failNextCreation: true }
    });

    assertApiError(
      () => wrappedFailureService.create({
        currentRole: 'guest_user',
        fingerprint: 'new',
        input: {
          emailCanonical: 'fresh@example.com',
          username: 'fresh-user'
        },
        passwordHash: 'hash'
      }),
      'ACCOUNT_CREATION_FAILED'
    );
  } finally {
    db.close();
  }
});

test('throttle formatting and failure recording cover seconds-only and default-category paths', () => {
  assert.equal(formatRetryAfterHuman(30), 'Try again in 30 seconds.');
  assert.equal(formatRetryAfterHuman(61), 'Try again in 1 minute 1 second.');

  const recordedFailures = [];
  const service = createRegistrationThrottleService({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    metricCollector: {
      recordThrottleActivation() {},
      recordValidationFailure() {}
    },
    registrationAttemptWindowModel: {
      getActiveCooldown() {
        return null;
      },
      getRecentFailureCount() {
        return 0;
      },
      recordFailure(failure) {
        recordedFailures.push(failure.failureCategory);
      },
      setCooldown() {}
    },
    securityEventLogger: {
      record() {}
    }
  });

  assert.equal(service.recordFailedAttempt({
    emailCanonical: 'player@example.com',
    username: 'player'
  }, []), null);
  assert.deepEqual(recordedFailures, ['validation_failed']);
});

test('registration routes cover duplicate-email validation and custom invalid categories', async () => {
  const logger = createSecurityEventLogger();
  const metrics = createRegistrationMetrics();
  const duplicateRouter = createRegistrationRouter({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    metricCollector: metrics,
    registrationCreateService: {
      findReplay() {
        return null;
      },
      async register() {
        return {
          account: {},
          isReplay: false,
          profile: {}
        };
      }
    },
    registrationThrottleService: {
      assertNotThrottled() {},
      recordFailedAttempt() {
        return null;
      }
    },
    registrationValidationService: createRegistrationValidationService({
      playerAccountModel: {
        findByIdentity() {
          return {
            byEmail: { accountId: 'email' },
            byUsername: null
          };
        }
      }
    }),
    securityEventLogger: logger
  });

  const duplicateApp = express();
  duplicateApp.use(express.json());
  duplicateApp.use('/api/players', duplicateRouter);
  duplicateApp.use(errorHandler);

  const duplicateServer = await startTestServer(duplicateApp);
  try {
    const response = await postRegistration(duplicateServer.baseUrl, {
      email: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    });

    assert.equal(response.status, 409);
    assert.equal(response.body.errorCode, 'duplicate_email');
  } finally {
    await duplicateServer.close();
  }

  const customLogger = createSecurityEventLogger();
  const customMetrics = createRegistrationMetrics();
  const customRouter = createRegistrationRouter({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    metricCollector: customMetrics,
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
      recordFailedAttempt() {
        return null;
      }
    },
    registrationValidationService: {
      assertIdentityAvailable() {}
    },
    securityEventLogger: customLogger
  });

  const customApp = express();
  customApp.use(express.json());
  customApp.use('/api/players', customRouter);
  customApp.use(errorHandler);

  const customServer = await startTestServer(customApp);
  try {
    const response = await postRegistration(customServer.baseUrl, {
      email: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.errorCode, 'custom_invalid');
    assert.deepEqual(customLogger.listEvents()[0].metadata.categories, ['custom_invalid']);
  } finally {
    await customServer.close();
  }
});

test('registration routes return the replay success payload when register resolves an idempotent replay', async () => {
  const logger = createSecurityEventLogger();
  const metrics = createRegistrationMetrics();
  const replayRouter = createRegistrationRouter({
    clock: {
      now: () => new Date('2026-03-13T12:00:00.000Z')
    },
    metricCollector: metrics,
    registrationCreateService: {
      findReplay() {
        return null;
      },
      async register() {
        return {
          account: {
            accountId: 'account-replay',
            role: 'registered_user',
            status: 'active'
          },
          isReplay: true,
          profile: {
            eloRating: 1000,
            matchHistoryEnabled: true
          }
        };
      }
    },
    registrationThrottleService: {
      assertNotThrottled() {},
      recordFailedAttempt() {
        return null;
      }
    },
    registrationValidationService: {
      assertIdentityAvailable() {}
    },
    securityEventLogger: logger
  });

  const replayApp = express();
  replayApp.use(express.json());
  replayApp.use('/api/players', replayRouter);
  replayApp.use(errorHandler);

  const replayServer = await startTestServer(replayApp);
  try {
    const response = await postRegistration(replayServer.baseUrl, {
      email: 'player@example.com',
      password: 'StrongPass1',
      username: 'player'
    });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      accountId: 'account-replay',
      eloTrackingEnabled: true,
      idempotentReplay: true,
      matchHistoryEnabled: true,
      message: 'The existing registration result has been returned.',
      role: 'registered_user',
      status: 'active'
    });
  } finally {
    await replayServer.close();
  }
});

test('createApp, startServer, and runCliEntry cover bootstrapping branches', () => {
  const originalDbPath = process.env.SQLITE_DB_PATH;
  const originalPort = process.env.PORT;
  const originalConfig = dotenv.config;
  const originalLog = console.log;
  const originalListen = express.application.listen;
  const tempDbPath = createTempDatabasePath('server-test.sqlite');
  const defaultDbPath = path.resolve(coverageDir, '../../.data/registration.sqlite');

  const injectedLogger = createSecurityEventLogger();
  const injectedMetrics = createRegistrationMetrics();
  const injectedApp = createApp({
    databasePath: ':memory:',
    metricCollector: injectedMetrics,
    securityEventLogger: injectedLogger
  });
  injectedApp.locals.registrationContext.db.close();
  assert.equal(injectedApp.locals.registrationContext.metricCollector, injectedMetrics);
  assert.equal(injectedApp.locals.registrationContext.securityEventLogger, injectedLogger);

  delete process.env.SQLITE_DB_PATH;
  const defaultApp = createApp({
    hashPasswordImplementation: async () => 'hash'
  });
  defaultApp.locals.registrationContext.db.close();
  assert.equal(fs.existsSync(defaultDbPath), true);

  process.env.SQLITE_DB_PATH = tempDbPath;
  process.env.PORT = '4321';

  let configCalls = 0;
  let logCalls = 0;
  let listenPort = null;
  let started = 0;

  dotenv.config = () => {
    configCalls += 1;
    return undefined;
  };
  console.log = () => {
    logCalls += 1;
  };
  express.application.listen = (port, callback) => {
    listenPort = port;
    callback?.();
    return {
      close() {}
    };
  };

  const starter = () => {
    started += 1;
    return 'started';
  };

  try {
    const server = startServer();
    assert.equal(typeof server.close, 'function');
    assert.equal(listenPort, 4321);
    assert.equal(configCalls, 1);
    assert.equal(logCalls, 1);

    assert.equal(
      runCliEntry({
        argvPath: '/tmp/other.js',
        filename: '/tmp/server.js',
        starter
      }),
      null
    );
    assert.equal(
      runCliEntry({
        argvPath: '/tmp/server.js',
        filename: '/tmp/server.js',
        starter
      }),
      'started'
    );
    assert.equal(started, 1);
  } finally {
    dotenv.config = originalConfig;
    console.log = originalLog;
    express.application.listen = originalListen;
    if (originalDbPath === undefined) {
      delete process.env.SQLITE_DB_PATH;
    } else {
      process.env.SQLITE_DB_PATH = originalDbPath;
    }
    if (originalPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = originalPort;
    }
  }
});

test('createApp applies positive direct-message environment overrides', () => {
  const envKeys = [
    'DIRECT_MESSAGES_DEDUPE_WINDOW_SECONDS',
    'DIRECT_MESSAGES_MAX_MESSAGE_LENGTH',
    'DIRECT_MESSAGES_RATE_LIMIT_MAX_ACCEPTED',
    'DIRECT_MESSAGES_RATE_LIMIT_WINDOW_SECONDS',
    'DIRECT_MESSAGES_RETENTION_DAYS'
  ];
  const originalEnv = Object.fromEntries(
    envKeys.map((key) => [key, process.env[key]])
  );

  process.env.DIRECT_MESSAGES_DEDUPE_WINDOW_SECONDS = '120';
  process.env.DIRECT_MESSAGES_MAX_MESSAGE_LENGTH = '280';
  process.env.DIRECT_MESSAGES_RATE_LIMIT_MAX_ACCEPTED = '7';
  process.env.DIRECT_MESSAGES_RATE_LIMIT_WINDOW_SECONDS = '45';
  process.env.DIRECT_MESSAGES_RETENTION_DAYS = '30';

  try {
    const app = createApp({
      databasePath: ':memory:'
    });

    assert.equal(app.locals.directMessagesContext.policy.dedupeWindowSeconds, 120);
    assert.equal(app.locals.directMessagesContext.policy.maxMessageLength, 280);
    assert.equal(app.locals.directMessagesContext.policy.rateLimitMaxAccepted, 7);
    assert.equal(app.locals.directMessagesContext.policy.rateLimitWindowSeconds, 45);
    assert.equal(app.locals.directMessagesContext.policy.retentionDays, 30);
    app.locals.registrationContext.db.close();
  } finally {
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
  }
});

test('createApp honors explicit dataset snapshot persistence override from environment', () => {
  const envKey = 'DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE';
  const originalValue = process.env[envKey];
  process.env[envKey] = 'true';

  try {
    const app = createApp({
      databasePath: ':memory:'
    });
    assert.equal(
      app.locals.datasetRefreshContext.config.persistRelationshipSnapshotsInSqlite,
      true
    );
    app.locals.registrationContext.db.close();
  } finally {
    if (originalValue === undefined) {
      delete process.env[envKey];
    } else {
      process.env[envKey] = originalValue;
    }
  }
});

test('createApp inline authoritative validator rejects gameplay and canonical failures', () => {
  const app = createApp({
    databasePath: ':memory:'
  });

  try {
    const realtimeMatchService = app.locals.realtimeMatchContext.services.realtimeMatchService;
    const participants = [
      {
        accountId: 'account-host',
        displayName: 'Host',
        participantId: 'participant-host',
        role: 'registered_user'
      }
    ];

    realtimeMatchService.createMatch({
      matchId: 'match-inline-gameplay',
      participants,
      turnOwnerParticipantId: 'participant-host'
    });
    const gameplayRejected = realtimeMatchService.submitAction({
      action: {
        gameplayRuleValid: false
      },
      actor: {
        accountId: 'account-host',
        role: 'registered_user'
      },
      matchId: 'match-inline-gameplay',
      participantId: 'participant-host'
    });
    assert.equal(gameplayRejected.validationStatus, 'rejected_invalid');
    assert.equal(gameplayRejected.reasonCode, 'gameplay_rule_invalid');

    realtimeMatchService.createMatch({
      matchId: 'match-inline-canonical',
      participants,
      turnOwnerParticipantId: 'participant-host'
    });
    const canonicalRejected = realtimeMatchService.submitAction({
      action: {
        canonicalRelationshipValid: false
      },
      actor: {
        accountId: 'account-host',
        role: 'registered_user'
      },
      matchId: 'match-inline-canonical',
      participantId: 'participant-host'
    });
    assert.equal(canonicalRejected.validationStatus, 'rejected_invalid');
    assert.equal(canonicalRejected.reasonCode, 'canonical_relationship_invalid');
  } finally {
    app.locals.registrationContext.db.close();
  }
});

test('createApp turn-duration resolver falls back when runtime match data is missing or invalid', () => {
  const app = createApp({
    databasePath: ':memory:'
  });

  try {
    const matchRuntimeService = app.locals.validationContext.services.matchRuntimeService;
    const turnTimerService = app.locals.validationContext.services.turnTimerService;
    const originalGetMatch = matchRuntimeService.getMatch;
    const startedAt = '2026-03-24T12:00:00.000Z';

    matchRuntimeService.getMatch = () => null;
    const noMatchTimer = turnTimerService.setTurnTimer({
      matchId: 'match-missing-runtime',
      startedAt,
      turnId: 'turn-1'
    });
    assert.equal(
      Date.parse(noMatchTimer.expiresAt) - Date.parse(noMatchTimer.startedAt),
      30_000
    );

    matchRuntimeService.getMatch = () => ({
      turnTimerSeconds: 0
    });
    const invalidDurationTimer = turnTimerService.setTurnTimer({
      matchId: 'match-invalid-runtime',
      startedAt,
      turnId: 'turn-2'
    });
    assert.equal(
      Date.parse(invalidDurationTimer.expiresAt) - Date.parse(invalidDurationTimer.startedAt),
      30_000
    );

    matchRuntimeService.getMatch = originalGetMatch;
  } finally {
    app.locals.registrationContext.db.close();
  }
});

test('createApp hydrates active dataset snapshots from graph state when SQLite snapshot persistence is disabled', () => {
  const envKey = 'DATASET_REFRESH_PERSIST_RELATIONSHIP_SNAPSHOTS_IN_SQLITE';
  const originalEnvValue = process.env[envKey];
  process.env[envKey] = 'false';

  const app = createApp({
    databasePath: ':memory:'
  });

  try {
    const datasetVersionRepository = app.locals.datasetRefreshContext.repositories.datasetVersionRepository;
    const playerRelationshipRepository = app.locals.graphContext.repository;

    playerRelationshipRepository.upsertTeammateRelationship({
      lastValidatedFromSourceAt: '2026-04-01T12:00:00.000Z',
      playerAId: '8477934',
      playerBId: '8478402',
      sourceSnapshotId: 'snapshot-hydrate-current',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    });

    datasetVersionRepository.seedPublishedDataset({
      datasetVersionId: 'dataset-hydrate-current',
      publishedAt: '2026-04-01T12:00:00.000Z',
      publishedFromRefreshRunId: 'refresh-hydrate-current',
      relationshipSnapshot: [],
      sourceCutoffAt: '2026-04-01T11:59:00.000Z',
      stalenessDeadlineAt: '2026-04-02T12:00:00.000Z'
    });

    const currentDataset = datasetVersionRepository.getCurrentDataset();
    assert.equal(currentDataset.relationshipSnapshot.length, 1);
    assert.equal(
      currentDataset.relationshipSnapshot[0].relationshipId,
      '8477934::8478402::22::2025-2026::2025021042::regular_season'
    );
  } finally {
    app.locals.registrationContext.db.close();
    if (originalEnvValue === undefined) {
      delete process.env[envKey];
    } else {
      process.env[envKey] = originalEnvValue;
    }
  }
});
