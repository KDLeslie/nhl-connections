/* Purpose: Close remaining backend coverage gaps with focused branch tests for scheduler, env, auth, lobby start, and refresh repositories. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { assertRefreshPrivilegedCaller } from '../../src/api/admin/datasetRefresh/refreshAuthorization.js';
import { getDatasetRefreshSchedulerEnv } from '../../src/config/env.js';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createExternalDatasetRefreshScheduler } from '../../src/jobs/datasetRefresh/externalDatasetRefreshScheduler.js';
import {
  DAILY_REFRESH_RUN_STATUSES,
  REFRESH_FAILURE_ALERT_STATUSES
} from '../../src/models/datasetRefresh/index.js';
import { createPublicLobbyParticipant, createPublicLobbyRecord } from '../../src/models/publicLobby.js';
import { ROLES } from '../../src/security/roles.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchmakingService } from '../../src/services/matchmakingService.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';
import { createPublicLobbyEventsPublisher } from '../../src/services/realtime/publicLobbyEvents.js';
import { createDatasetVersionRepository } from '../../src/services/datasetRefresh/datasetVersionRepository.js';
import { createRefreshRunAuditService } from '../../src/services/datasetRefresh/refreshRunAuditService.js';
import { createRefreshRunRepository } from '../../src/services/datasetRefresh/refreshRunRepository.js';
import { createFakeClock } from '../helpers/test-app.js';

function createJsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return JSON.stringify(payload);
    }
  };
}

function createTextResponse(status, text) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return text;
    }
  };
}

function restoreEnv(originalEnv) {
  Object.keys(process.env).forEach((key) => {
    if (!(key in originalEnv)) {
      delete process.env[key];
    }
  });
  Object.entries(originalEnv).forEach(([key, value]) => {
    process.env[key] = value;
  });
}

function createPreferences(maxPlayers = 4) {
  return {
    region: 'ca-central',
    settings: {
      maxPlayers,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    }
  };
}

function wrapDbWithMissingCandidateSnapshot({ candidateVersionId, db }) {
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        all(...args) {
          return statement.all(...args);
        },
        get(...args) {
          const row = statement.get(...args);
          if (
            row &&
            typeof sql === 'string' &&
            sql.includes('FROM dataset_refresh_candidate_versions') &&
            sql.includes('WHERE candidate_version_id = ?') &&
            args[0] === candidateVersionId
          ) {
            const withoutSnapshot = {
              ...row
            };
            delete withoutSnapshot.relationship_snapshot;
            return withoutSnapshot;
          }
          return row;
        },
        run(...args) {
          return statement.run(...args);
        }
      };
    },
    transaction(handler) {
      return db.transaction(handler);
    }
  };
}

test('refresh authorization accepts array-form role and secret headers', () => {
  const originalSecret = process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET;
  process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET = 'array-secret';

  try {
    assert.doesNotThrow(() =>
      assertRefreshPrivilegedCaller({
        headers: {
          'x-internal-caller-secret': ['array-secret'],
          'x-player-role': ['backend_service']
        }
      })
    );

    assert.doesNotThrow(() =>
      assertRefreshPrivilegedCaller({
        headers: {
          'x-player-role': ['admin']
        }
      })
    );
  } finally {
    if (originalSecret === undefined) {
      delete process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET;
    } else {
      process.env.DATASET_REFRESH_INTERNAL_CALLER_SECRET = originalSecret;
    }
  }
});

test('dataset refresh scheduler env parses booleans, defaults, and explicit overrides', () => {
  const originalEnv = {
    ...process.env
  };

  try {
    delete process.env.PORT;
    delete process.env.DATASET_REFRESH_SCHEDULER_BASE_URL;
    delete process.env.DATASET_REFRESH_SCHEDULER_ENABLED;
    delete process.env.DATASET_REFRESH_SCHEDULER_REQUIRE_PRODUCTION_MODE;
    delete process.env.DATASET_REFRESH_SCHEDULER_STARTUP_CATCHUP_ENABLED;
    delete process.env.DATASET_REFRESH_SMTP_SECURE;

    const defaults = getDatasetRefreshSchedulerEnv();
    assert.equal(defaults.baseUrl, 'http://127.0.0.1:3100');
    assert.equal(defaults.enabled, false);
    assert.equal(defaults.requireProductionMode, true);
    assert.equal(defaults.startupCatchupEnabled, true);
    assert.equal(defaults.smtp.secure, false);

    process.env.PORT = '4200';
    process.env.DATASET_REFRESH_SCHEDULER_ALERT_EMAIL_TO = 'ops@example.test';
    process.env.DATASET_REFRESH_SCHEDULER_ENABLED = 'true';
    process.env.DATASET_REFRESH_SCHEDULER_MAX_TRIGGER_RETRIES = '4';
    process.env.DATASET_REFRESH_SCHEDULER_POLL_INTERVAL_MS = '30000';
    process.env.DATASET_REFRESH_SCHEDULER_REQUIRE_PRODUCTION_MODE = 'false';
    process.env.DATASET_REFRESH_SCHEDULER_RETRY_BASE_DELAY_MS = '250';
    process.env.DATASET_REFRESH_SMTP_FROM = 'scheduler@example.test';
    process.env.DATASET_REFRESH_SMTP_HOST = 'smtp.example.test';
    process.env.DATASET_REFRESH_SMTP_PASSWORD = 'password';
    process.env.DATASET_REFRESH_SMTP_PORT = '465';
    process.env.DATASET_REFRESH_SMTP_SECURE = 'not-a-boolean';
    process.env.DATASET_REFRESH_SMTP_USER = 'scheduler-user';
    process.env.DATASET_REFRESH_SCHEDULER_STARTUP_CATCHUP_ENABLED = 'TRUE';
    process.env.DATASET_REFRESH_SCHEDULER_TRIGGER_HOUR_UTC = '10';

    const configured = getDatasetRefreshSchedulerEnv();
    assert.equal(configured.alertEmailTo, 'ops@example.test');
    assert.equal(configured.baseUrl, 'http://127.0.0.1:4200');
    assert.equal(configured.enabled, true);
    assert.equal(configured.maxTriggerRetries, 4);
    assert.equal(configured.pollIntervalMs, 30000);
    assert.equal(configured.requireProductionMode, false);
    assert.equal(configured.retryBaseDelayMs, 250);
    assert.equal(configured.smtp.from, 'scheduler@example.test');
    assert.equal(configured.smtp.host, 'smtp.example.test');
    assert.equal(configured.smtp.password, 'password');
    assert.equal(configured.smtp.port, 465);
    assert.equal(configured.smtp.secure, false);
    assert.equal(configured.smtp.user, 'scheduler-user');
    assert.equal(configured.startupCatchupEnabled, true);
    assert.equal(configured.triggerHourUtc, 10);

    process.env.DATASET_REFRESH_SCHEDULER_BASE_URL = 'https://scheduler.example.test';
    process.env.DATASET_REFRESH_SCHEDULER_ENABLED = 'false';
    process.env.DATASET_REFRESH_SMTP_SECURE = 'false';

    const explicit = getDatasetRefreshSchedulerEnv();
    assert.equal(explicit.baseUrl, 'https://scheduler.example.test');
    assert.equal(explicit.enabled, false);
    assert.equal(explicit.smtp.secure, false);
  } finally {
    restoreEnv(originalEnv);
  }
});

test('external scheduler handles disabled catchup, non-retryable failures, and next-slot calculations', async () => {
  let fetchCount = 0;
  const alerts = [];
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 2,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      fetchCount += 1;
      return createTextResponse(400, 'plain failure text');
    },
    logger: {
      error() {},
      info() {},
      warn() {}
    },
    notifyAlert: (alert) => {
      alerts.push(alert);
    }
  });

  const nextBeforeTick = scheduler.getNextScheduledSlotIso();
  assert.equal(nextBeforeTick, '2026-03-17T09:00:00.000Z');
  assert.equal(scheduler.getLastHandledSlotIso(), null);

  await scheduler.runStartupCatchup();
  assert.equal(fetchCount, 0);

  await scheduler.runTickNow();
  assert.equal(fetchCount, 1);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventType, 'refresh_trigger_failed');
  assert.equal(alerts[0].message.includes('plain failure text'), true);
  assert.equal(scheduler.getLastHandledSlotIso(), '2026-03-16T09:00:00.000Z');
  assert.equal(scheduler.getNextScheduledSlotIso(), '2026-03-17T09:00:00.000Z');

  await scheduler.runTickNow();
  assert.equal(fetchCount, 1);
});

test('external scheduler skips overlapping ticks and duplicate-slot outcomes', async () => {
  let releaseFetch;
  const gate = new Promise((resolve) => {
    releaseFetch = resolve;
  });
  const warnings = [];
  let fetchCount = 0;

  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      fetchCount += 1;
      await gate;
      return createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      });
    },
    logger: {
      error() {},
      info() {},
      warn(message) {
        warnings.push(message);
      }
    }
  });

  const firstTick = scheduler.runTickNow();
  const secondTick = scheduler.runTickNow();

  releaseFetch();
  await firstTick;
  await secondTick;

  assert.equal(fetchCount, 1);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].includes('Skipping scheduler tick'), true);
});

test('external scheduler start and stop manage interval lifecycle and alert-delivery failures', async () => {
  let intervalCallback = null;
  let setIntervalCallCount = 0;
  const clearedHandles = [];
  const errorLogs = [];

  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/api/admin/dataset-refresh/runs')) {
        return createJsonResponse(202, {
          refreshRunId: 'refresh-status-failure'
        });
      }

      return createTextResponse(503, 'status read unavailable');
    },
    logger: {
      error(message) {
        errorLogs.push(message);
      },
      info() {},
      warn() {}
    },
    notifyAlert: async () => {
      throw new Error('mailer offline');
    },
    setIntervalImplementation: (callback) => {
      intervalCallback = callback;
      setIntervalCallCount += 1;
      return 'interval-handle';
    },
    clearIntervalImplementation: (handle) => {
      clearedHandles.push(handle);
    }
  });

  scheduler.stop();
  scheduler.start();
  scheduler.start();

  assert.equal(setIntervalCallCount, 1);
  assert.equal(typeof intervalCallback, 'function');

  intervalCallback();
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

  assert.equal(scheduler.getLastHandledSlotIso(), '2026-03-16T09:00:00.000Z');
  assert.equal(
    errorLogs.some((entry) => entry.includes('Failed to deliver scheduler alert email.')),
    true
  );

  scheduler.stop();
  assert.deepEqual(clearedHandles, ['interval-handle']);
});

test('external scheduler covers defensive parsing, retry edge cases, and non-Error failures', async () => {
  const schedulerWithoutNotifier = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => ({
      ok: false,
      status: 418,
      async text() {
        return undefined;
      }
    }),
    logger: {}
  });

  await schedulerWithoutNotifier.runTickNow();
  assert.equal(schedulerWithoutNotifier.getLastHandledSlotIso(), '2026-03-16T09:00:00.000Z');

  const retryableStatusAlerts = [];
  const schedulerRetryableStatus = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => createTextResponse(503, ''),
    logger: {
      error() {},
      info() {},
      warn() {}
    },
    notifyAlert: (alert) => {
      retryableStatusAlerts.push(alert);
    }
  });

  await schedulerRetryableStatus.runTickNow();
  assert.equal(retryableStatusAlerts.length, 1);
  assert.equal(retryableStatusAlerts[0].eventType, 'refresh_trigger_failed_after_retries');

  let zeroRetryFetchCount = 0;
  const zeroRetryAlerts = [];
  const schedulerWithZeroRetries = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 0,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      zeroRetryFetchCount += 1;
      return createTextResponse(503, 'should-not-run');
    },
    logger: {
      error() {},
      info() {},
      warn() {}
    },
    notifyAlert: (alert) => {
      zeroRetryAlerts.push(alert);
    }
  });

  await schedulerWithZeroRetries.runTickNow();
  assert.equal(zeroRetryFetchCount, 0);
  assert.equal(zeroRetryAlerts.length, 1);
  assert.equal(zeroRetryAlerts[0].message.includes('Unknown retry failure.'), true);

  const thrownStringAlerts = [];
  const schedulerWithThrownString = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      return Promise.reject('string-network-failure');
    },
    logger: {
      error() {},
      info() {},
      warn() {}
    },
    notifyAlert: (alert) => {
      thrownStringAlerts.push(alert);
    }
  });

  await schedulerWithThrownString.runTickNow();
  assert.equal(thrownStringAlerts.length, 1);
  assert.equal(thrownStringAlerts[0].message.includes('string-network-failure'), true);

  const errorLogs = [];
  const schedulerWithMissingRunId = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 100,
      startupCatchupEnabled: false,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(202, {
        message: 'missing id'
      }),
    logger: {
      error(message) {
        errorLogs.push(message);
      },
      info() {},
      warn() {}
    },
    notifyAlert: () => Promise.reject('mailer-string-failure')
  });

  await schedulerWithMissingRunId.runTickNow();
  assert.equal(
    errorLogs.some((entry) => entry.includes('Failed to deliver scheduler alert email.')),
    true
  );
});

test('join-attempt service initializes public match runtime with account, guest, and fallback participant mappings', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const publisher = createPublicLobbyEventsPublisher();

  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RUNTIME-MAP',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Registered Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-account',
          playerId: 'account:account-existing',
          ready: true
        }),
        createPublicLobbyParticipant({
          displayName: 'Legacy Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-legacy',
          playerId: 'legacy-player-id',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 3,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  const matchmakingService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository
  });

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService,
    playerRelationshipRepository: {
      listRelationships() {
        return [
          {
            playerAId: 'player-fallback-seed',
            playerBId: 'player-other'
          }
        ];
      }
    },
    publicLobbyEventsPublisher: publisher
  });

  const response = joinAttemptService.joinPublicLobby({
    player: {
      displayName: 'Guest Joiner',
      guestSessionId: 'guest-runtime',
      role: ROLES.GUEST_USER
    },
    preferences: createPreferences(3)
  });

  assert.equal(response.result, 'assigned');
  assert.equal(createdMatchPayload.matchId, 'PUBLIC-RUNTIME-MAP');
  assert.equal(
    ['player-fallback-seed', 'player-other'].includes(createdMatchPayload.currentPlayerId),
    true
  );
  assert.equal(createdMatchPayload.participants.length, 3);
  assert.equal(createdMatchPayload.participants[0].accountId, 'account-existing');
  assert.equal(createdMatchPayload.participants[0].role, 'registered_user');
  assert.equal(createdMatchPayload.participants[1].participantId, 'participant-legacy');
  assert.equal(createdMatchPayload.participants[1].role, 'guest_user');
  assert.equal(createdMatchPayload.participants[2].guestSessionId, 'guest-runtime');
  assert.equal(createdMatchPayload.participants[2].role, 'guest_user');
});

test('join-attempt service uses relationship-backed random starters with fallback defaults when relationships are unavailable', () => {
  const runScenario = (serviceId, playerRelationshipRepository) => {
    const clock = createFakeClock('2026-03-15T19:00:00.000Z');
    const lobbyRepository = createLobbyRepository();
    lobbyRepository.seedLobby(
      createPublicLobbyRecord({
        createdAt: clock.now().toISOString(),
        lobbyId: `PUBLIC-RUNTIME-${serviceId}`,
        participants: [
          createPublicLobbyParticipant({
            displayName: 'Existing',
            joinedAt: clock.now().toISOString(),
            participantId: `participant-existing-${serviceId}`,
            playerId: `account:existing-${serviceId}`,
            ready: true
          })
        ],
        region: 'ca-central',
        settings: {
          maxPlayers: 2,
          ruleVariants: ['captains_pick'],
          timerRules: 'standard'
        }
      })
    );

    const matchmakingService = createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository
    });

    let createdMatchPayload = null;
    const joinAttemptService = createJoinAttemptService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository,
      matchRuntimeService: {
        createMatch(input) {
          createdMatchPayload = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      },
      matchmakingService,
      playerRelationshipRepository,
      publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
    });

    const result = joinAttemptService.joinPublicLobby({
      player: {
        accountId: `account-${serviceId}`,
        displayName: `Account ${serviceId}`,
        role: ROLES.REGISTERED_USER
      },
      preferences: createPreferences(2)
    });

    assert.equal(result.result, 'assigned');
    return createdMatchPayload.currentPlayerId;
  };

  assert.equal(runScenario('missing', undefined), '8478402');
  assert.equal(
    runScenario('empty', {
      listRelationships() {
        return [];
      }
    }),
    '8478402'
  );
  assert.equal(
    runScenario('invalid-fallback', {
      listRelationships() {
        return [
          {
            playerAId: '   ',
            playerBId: '8477934'
          }
        ];
      }
    }),
    '8477934'
  );
  assert.equal(
    ['8477934', '8478402'].includes(
      runScenario('default-present', {
        listRelationships() {
          return [
            {
              playerAId: '8478402',
              playerBId: '8477934'
            }
          ];
        }
      })
    ),
    true
  );
  assert.equal(
    ['8477934', '8478402'].includes(
      runScenario('default-present-repeat', {
        listRelationships() {
          return [
            {
              playerAId: '8478402',
              playerBId: '8477934'
            }
          ];
        }
      })
    ),
    true
  );
  assert.equal(
    runScenario('single-candidate', {
      listRelationships() {
        return [
          {
            playerAId: 'single-candidate-id',
            playerBId: '   '
          }
        ];
      }
    }),
    'single-candidate-id'
  );
});

test('join-attempt service skips runtime creation when a match already exists or fewer than two active participants remain', () => {
  const clock = createFakeClock('2026-03-15T20:00:00.000Z');

  const existingRuntimeRepository = createLobbyRepository();
  existingRuntimeRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RUNTIME-EXISTS',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Existing Participant',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          playerId: 'account:existing-runtime',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );
  let existingRuntimeCreateCalls = 0;
  const existingRuntimeService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: existingRuntimeRepository,
    matchRuntimeService: {
      createMatch() {
        existingRuntimeCreateCalls += 1;
        return null;
      },
      getMatch() {
        return {
          matchId: 'PUBLIC-RUNTIME-EXISTS'
        };
      }
    },
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository: existingRuntimeRepository
    }),
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });
  const existingRuntimeResult = existingRuntimeService.joinPublicLobby({
    player: {
      accountId: 'account-existing-runtime-join',
      displayName: 'Runtime Join',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });
  assert.equal(existingRuntimeResult.result, 'assigned');
  assert.equal(existingRuntimeCreateCalls, 0);

  const singleParticipantRepository = createLobbyRepository();
  singleParticipantRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RUNTIME-SINGLE',
      participants: [],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      },
      status: 'in_progress'
    })
  );
  let singleParticipantCreateCalls = 0;
  const singleParticipantService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository: singleParticipantRepository,
    matchRuntimeService: {
      createMatch() {
        singleParticipantCreateCalls += 1;
        return null;
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: {
      confirmLobbySelection() {
        return {
          kind: 'ready',
          lobby: singleParticipantRepository.getLobby('PUBLIC-RUNTIME-SINGLE')
        };
      },
      findCompatibleLobby() {
        return {
          lobbyId: 'PUBLIC-RUNTIME-SINGLE'
        };
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });
  const singleParticipantResult = singleParticipantService.joinPublicLobby({
    player: {
      accountId: 'account-single-runtime',
      displayName: 'Single Runtime',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });
  assert.equal(singleParticipantResult.result, 'assigned');
  assert.equal(singleParticipantCreateCalls, 0);
});

function createPrivateLobbyStartDependencies({
  lobby,
  matchRuntimeService,
  playerRelationshipRepository,
  randomIntImplementation
}) {
  const errorCatalog = {
    create(errorCode) {
      const error = new Error(errorCode);
      error.errorCode = errorCode;
      return error;
    }
  };

  return {
    clock: {
      now: () => new Date('2026-03-16T00:00:00.000Z')
    },
    errorCatalog,
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: {
      getLobby(lobbyId) {
        if (!lobby || lobby.lobbyId !== lobbyId) {
          return null;
        }
        return structuredClone(lobby);
      },
      updateLobby(lobbyId, updater) {
        if (!lobby || lobby.lobbyId !== lobbyId) {
          return null;
        }
        const updated = updater(structuredClone(lobby));
        Object.assign(lobby, updated);
        return structuredClone(lobby);
      }
    },
    matchRuntimeService,
    playerRelationshipRepository,
    randomIntImplementation
  };
}

test('private-lobby start service covers not-found and already-started runtime branches', () => {
  const noLobbyService = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: null,
      matchRuntimeService: {
        createMatch() {
          throw new Error('should not be called');
        },
        getMatch() {
          return null;
        }
      }
    })
  );

  assert.throws(
    () => noLobbyService.startMatch({
      lobbyId: 'missing-lobby',
      sessionAccountId: 'host-account'
    }),
    (error) => error.errorCode === 'LOBBY_NOT_FOUND'
  );

  const startedLobby = {
    connectedAt: '2026-03-16T00:00:00.000Z',
    hostAccountId: 'host-account',
    hostParticipantId: 'participant-host',
    lobbyId: 'private-started',
    matchStartedAt: '2026-03-16T00:01:00.000Z',
    participants: [
      {
        accountId: 'host-account',
        participantId: 'participant-host'
      },
      {
        participantId: 'participant-guest',
        playerId: 'guest:guest-1'
      }
    ],
    status: 'active',
    visibility: 'private'
  };

  const existingMatch = {
    matchId: 'private-started'
  };

  const alreadyStartedService = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: startedLobby,
      matchRuntimeService: {
        createMatch() {
          throw new Error('should not create a new match runtime');
        },
        getMatch() {
          return existingMatch;
        }
      }
    })
  );

  const returnedLobby = alreadyStartedService.startMatch({
    lobbyId: 'private-started',
    sessionAccountId: 'host-account'
  });

  assert.equal(returnedLobby.matchStartedAt, '2026-03-16T00:01:00.000Z');
});

test('private-lobby start service maps fallback guest participants and resolves default seeded starters', () => {
  const lobby = {
    connectedAt: '2026-03-16T00:00:00.000Z',
    hostAccountId: 'host-account',
    hostParticipantId: 'participant-host',
    lobbyId: 'private-create-runtime',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'host-account',
        participantId: 'participant-host'
      },
      {
        participantId: 'participant-legacy',
        playerId: 'legacy-private-player'
      }
    ],
    status: 'active',
    visibility: 'private'
  };

  let createdPayloadWithoutRelationships = null;
  const serviceWithoutRelationships = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: structuredClone(lobby),
      matchRuntimeService: {
        createMatch(input) {
          createdPayloadWithoutRelationships = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      }
    })
  );

  serviceWithoutRelationships.startMatch({
    lobbyId: 'private-create-runtime',
    sessionAccountId: 'host-account'
  });

  assert.equal(createdPayloadWithoutRelationships.currentPlayerId, '8478402');
  assert.equal(createdPayloadWithoutRelationships.participants[1].participantId, 'participant-legacy');
  assert.equal(createdPayloadWithoutRelationships.participants[1].role, 'guest_user');
  assert.equal(createdPayloadWithoutRelationships.participants[1].guestSessionId, undefined);

  let createdPayloadWithDefault = null;
  const serviceWithDefaultRelationship = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: {
        ...structuredClone(lobby),
        lobbyId: 'private-default-seed'
      },
      matchRuntimeService: {
        createMatch(input) {
          createdPayloadWithDefault = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      },
      playerRelationshipRepository: {
        listRelationships() {
          return [
            {
              playerAId: '8477934',
              playerBId: '8478402'
            }
          ];
        }
      }
    })
  );

  serviceWithDefaultRelationship.startMatch({
    lobbyId: 'private-default-seed',
    sessionAccountId: 'host-account'
  });

  assert.equal(
    ['8477934', '8478402'].includes(createdPayloadWithDefault.currentPlayerId),
    true
  );

  let createdPayloadWithInvalidFallback = null;
  const serviceWithInvalidFallbackRelationship = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: {
        ...structuredClone(lobby),
        lobbyId: 'private-invalid-fallback-seed'
      },
      matchRuntimeService: {
        createMatch(input) {
          createdPayloadWithInvalidFallback = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      },
      playerRelationshipRepository: {
        listRelationships() {
          return [
            {
              playerAId: '   ',
              playerBId: 'player-other'
            }
          ];
        }
      }
    })
  );

  serviceWithInvalidFallbackRelationship.startMatch({
    lobbyId: 'private-invalid-fallback-seed',
    sessionAccountId: 'host-account'
  });

  assert.equal(createdPayloadWithInvalidFallback.currentPlayerId, 'player-other');
});

test('join-attempt and private-lobby start services normalize fallback participant identities and seeded starter selection', () => {
  const clock = createFakeClock('2026-03-16T01:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  const loadoutSnapshotCalls = [];
  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-POWERUPS-FALLBACK',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Host',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-host',
          playerId: '   ',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          matchId: input.matchId
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: {
      confirmLobbySelection() {
        return {
          kind: 'ready',
          lobby: lobbyRepository.getLobby('PUBLIC-POWERUPS-FALLBACK')
        };
      },
      findCompatibleLobby() {
        return {
          lobbyId: 'PUBLIC-POWERUPS-FALLBACK'
        };
      }
    },
    playerRelationshipRepository: {
      getRandomCanonicalPlayerId() {
        return '   ';
      },
      listRelationships() {
        return [
          {
            playerAId: '8477934',
            playerBId: '8478402'
          }
        ];
      }
    },
    randomIntImplementation() {
      return 99;
    },
    prematchPowerupLoadoutService: {
      ensureSetupSession({ participantId }) {
        loadoutSnapshotCalls.push(participantId);
      },
      getDebugSnapshot({ participantId }) {
        loadoutSnapshotCalls.push(participantId);
        return null;
      }
      ,
      recordMatchStartLoadoutAssignment({ participantId }) {
        loadoutSnapshotCalls.push(participantId);
      },
      setSetupWindowState({ participantId }) {
        loadoutSnapshotCalls.push(participantId);
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });

  const joinResult = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'account-join-fallback',
      displayName: 'Join Fallback',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });

  assert.equal(joinResult.result, 'assigned');
  assert.equal(createdMatchPayload.currentPlayerId, '8477934');
  assert.equal(createdMatchPayload.participants[0].role, 'guest_user');
  assert.equal(loadoutSnapshotCalls.includes(''), false);
  assert.equal(loadoutSnapshotCalls.includes(null), false);
  assert.equal(loadoutSnapshotCalls.includes('account:account-join-fallback'), true);

  let createdPrivatePayload = null;
  const privateLobbyService = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: {
        connectedAt: '2026-03-16T01:00:00.000Z',
        hostAccountId: 'host-account',
        hostParticipantId: 'participant-host',
        lobbyId: 'private-random-index',
        matchStartedAt: null,
        participants: [
          {
            accountId: 'host-account',
            participantId: 'participant-host'
          },
          {
            participantId: 'participant-guest',
            playerId: 'guest:guest-1'
          }
        ],
        status: 'active',
        visibility: 'private'
      },
      matchRuntimeService: {
        createMatch(input) {
          createdPrivatePayload = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      },
      playerRelationshipRepository: {
        listRelationships() {
          return [
            {
              playerAId: '8477934',
              playerBId: '8478402'
            },
            {
              playerAId: '8471214',
              playerBId: '8474566'
            }
          ];
        }
      },
      randomIntImplementation() {
        return 99;
      }
    })
  );

  privateLobbyService.startMatch({
    lobbyId: 'private-random-index',
    sessionAccountId: 'host-account'
  });
  assert.equal(createdPrivatePayload.currentPlayerId, '8477934');
});

test('join-attempt prefers a trimmed random canonical starter and private-lobby start falls back when randomIntImplementation is unavailable', () => {
  const clock = createFakeClock('2026-03-16T02:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RANDOM-CANONICAL',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Host',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-host',
          playerId: 'account:host-account',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  let createdJoinPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdJoinPayload = input;
        return {
          ...input,
          matchId: input.matchId
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository
    }),
    playerRelationshipRepository: {
      getRandomCanonicalPlayerId() {
        return ' 8477934 ';
      },
      listRelationships() {
        return [
          {
            playerAId: '8478402',
            playerBId: '8471214'
          }
        ];
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });

  const joinResult = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'joiner-random-canonical',
      displayName: 'Joiner Random Canonical',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });

  assert.equal(joinResult.result, 'assigned');
  assert.equal(createdJoinPayload.currentPlayerId, '8477934');

  let createdPrivatePayload = null;
  const privateLobbyService = createPrivateLobbyStartService(
    createPrivateLobbyStartDependencies({
      lobby: {
        connectedAt: '2026-03-16T02:00:00.000Z',
        hostAccountId: 'host-account',
        hostParticipantId: 'participant-host',
        lobbyId: 'private-no-random-int',
        matchStartedAt: null,
        participants: [
          {
            accountId: 'host-account',
            participantId: 'participant-host'
          },
          {
            participantId: 'participant-guest',
            playerId: 'guest:guest-1'
          }
        ],
        status: 'active',
        visibility: 'private'
      },
      matchRuntimeService: {
        createMatch(input) {
          createdPrivatePayload = input;
          return {
            ...input,
            status: 'active'
          };
        },
        getMatch() {
          return null;
        }
      },
      playerRelationshipRepository: {
        listRelationships() {
          return [
            {
              playerAId: '8478402',
              playerBId: '8477934'
            },
            {
              playerAId: '8471214',
              playerBId: '8474566'
            }
          ];
        }
      },
      randomIntImplementation: null
    })
  );

  privateLobbyService.startMatch({
    lobbyId: 'private-no-random-int',
    sessionAccountId: 'host-account'
  });

  assert.equal(createdPrivatePayload.currentPlayerId, '8478402');
});

test('refresh-run audit service blocks overlapping run creation and delegates in-progress lookup', () => {
  const activeRun = {
    refreshRunId: 'refresh-active'
  };

  const auditService = createRefreshRunAuditService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository: {
      getCurrentDatasetOrThrow() {
        return {
          datasetVersionId: 'dataset-active'
        };
      },
      markCurrentDatasetAsLastKnownGood() {
        return {
          datasetVersionId: 'dataset-active'
        };
      }
    },
    refreshRunRepository: {
      createRun() {
        throw new Error('should not create while overlap exists');
      },
      findInProgressRun() {
        return activeRun;
      },
      getRun() {
        return null;
      },
      hasOpenAlertForRunId() {
        return false;
      },
      updateRun() {
        return null;
      }
    }
  });

  assert.throws(
    () =>
      auditService.createRun({
        scheduledStartAt: '2026-03-15T12:00:00.000Z',
        sourceCutoffAt: '2026-03-15T12:00:00.000Z',
        triggerType: 'scheduled'
      }),
    (error) => error.errorCode === 'dataset_refresh_run_in_progress'
  );

  assert.deepEqual(auditService.findInProgressRun(), activeRun);
});

test('refresh-run audit service no-change branch uses legacy dataset getter when metadata getter is unavailable', () => {
  const auditService = createRefreshRunAuditService({
    clock: {
      now: () => new Date('2026-03-15T12:30:00.000Z')
    },
    datasetVersionRepository: {
      getCurrentDatasetOrThrow() {
        return {
          datasetVersionId: 'dataset-legacy-current'
        };
      },
      markCurrentDatasetAsLastKnownGood() {
        return {
          datasetVersionId: 'dataset-legacy-current'
        };
      }
    },
    refreshRunRepository: {
      createRun(input) {
        return input;
      },
      findInProgressRun() {
        return null;
      },
      getRun() {
        return null;
      },
      hasOpenAlertForRunId() {
        return false;
      },
      updateRun(refreshRunId, update) {
        return {
          refreshRunId,
          ...update
        };
      }
    }
  });

  assert.equal(
    auditService.completeNoChangeRun('refresh-legacy').activeDatasetVersionAfterRun,
    'dataset-legacy-current'
  );
});

test('sqlite-backed dataset-version repository covers missing rows, candidate updates, listing, and current-row failures', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const clock = {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    };

    const repository = createDatasetVersionRepository({
      clock,
      db,
      maxDatasetStalenessHours: 24
    });

    const repositoryWithMissingSnapshot = createDatasetVersionRepository({
      clock,
      db: wrapDbWithMissingCandidateSnapshot({
        candidateVersionId: 'candidate-missing-snapshot',
        db
      }),
      maxDatasetStalenessHours: 24
    });
    const refreshRunRepository = createRefreshRunRepository({ db });

    refreshRunRepository.createRun({
      activeDatasetStateAfterRun: 'last_known_good',
      activeDatasetVersionAfterRun: repository.getCurrentDatasetOrThrow().datasetVersionId,
      actualStartAt: '2026-03-15T12:00:00.000Z',
      refreshRunId: 'refresh-1',
      runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
      scheduledStartAt: '2026-03-15T12:00:00.000Z',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z',
      triggerType: 'scheduled_daily'
    });

    assert.equal(repository.getCurrentDataset().datasetVersionId, 'dataset-bootstrap');
    assert.equal(repository.listPublishedDatasets().length >= 1, true);

    assert.throws(
      () => repository.getDatasetById('missing-dataset'),
      /No published validation dataset exists/
    );

    assert.throws(
      () =>
        repository.publishCandidate({
          candidateVersionId: 'missing-candidate',
          datasetVersionId: 'dataset-new',
          publishedAt: '2026-03-15T12:00:00.000Z',
          publishedFromRefreshRunId: 'refresh-1',
          sourceCutoffAt: '2026-03-15T12:00:00.000Z'
        }),
      /No candidate dataset exists/
    );

    db.prepare(`
      INSERT INTO dataset_refresh_candidate_versions (
        candidate_version_id,
        applied_at,
        change_record_count,
        integrity_status,
        refresh_run_id,
        source_window_end_at,
        source_window_start_at,
        validation_status,
        relationship_snapshot
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'candidate-bad-json',
      '2026-03-15T12:00:00.000Z',
      0,
      'passed',
      'refresh-1',
      '2026-03-15T12:00:00.000Z',
      '2026-03-15T00:00:00.000Z',
      'validated',
      '{not-json'
    );
    assert.deepEqual(repository.getCandidateVersion('candidate-bad-json').relationshipSnapshot, []);

    repository.createCandidateVersion({
      appliedAt: '2026-03-15T12:00:00.000Z',
      candidateVersionId: 'candidate-1',
      changeRecordCount: 1,
      integrityStatus: 'passed',
      refreshRunId: 'refresh-1',
      relationshipSnapshot: [
        {
          changedAt: '2026-03-15T12:00:00.000Z',
          playerAId: '8478402',
          playerBId: '8477934',
          relationshipId: '8478402::8477934::22::2025-2026::2025021001::regular_season',
          removed: false,
          supportingGameId: '2025021001',
          supportingGameType: 'regular_season',
          supportingSeasonLabel: '2025-2026',
          supportingTeamId: '22'
        }
      ],
      sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
      sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
      validationStatus: 'validated'
    });
    repository.createCandidateVersion({
      appliedAt: '2026-03-15T12:00:00.000Z',
      candidateVersionId: 'candidate-non-array-json',
      changeRecordCount: 1,
      integrityStatus: 'passed',
      refreshRunId: 'refresh-1',
      sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
      sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
      validationStatus: 'validated'
    });
    db.prepare(`
      UPDATE dataset_refresh_candidate_versions
      SET relationship_snapshot = ?
      WHERE candidate_version_id = ?
    `).run('{"snapshot":"not-array"}', 'candidate-non-array-json');
    assert.deepEqual(repository.getCandidateVersion('candidate-non-array-json').relationshipSnapshot, []);

    repositoryWithMissingSnapshot.createCandidateVersion({
      appliedAt: '2026-03-15T12:00:00.000Z',
      candidateVersionId: 'candidate-missing-snapshot',
      changeRecordCount: 1,
      integrityStatus: 'passed',
      refreshRunId: 'refresh-1',
      relationshipSnapshot: [],
      sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
      sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
      validationStatus: 'validated'
    });
    assert.deepEqual(
      repositoryWithMissingSnapshot.getCandidateVersion('candidate-missing-snapshot').relationshipSnapshot,
      []
    );

    const updatedCandidate = repository.updateCandidateVersion('candidate-1', {
      changeRecordCount: 2,
      relationshipSnapshot: []
    });
    assert.equal(updatedCandidate.changeRecordCount, 2);
    assert.deepEqual(updatedCandidate.relationshipSnapshot, []);
    const updatedCandidateWithoutSnapshot = repository.updateCandidateVersion('candidate-1', {
      changeRecordCount: 3
    });
    assert.equal(updatedCandidateWithoutSnapshot.changeRecordCount, 3);
    assert.deepEqual(updatedCandidateWithoutSnapshot.relationshipSnapshot, []);

    assert.throws(
      () => repository.updateCandidateVersion('missing-candidate', {}),
      /No candidate dataset exists/
    );

    repository.publishCandidate({
      candidateVersionId: 'candidate-1',
      datasetVersionId: 'dataset-1',
      publishedAt: '2026-03-15T12:10:00.000Z',
      publishedFromRefreshRunId: 'refresh-1',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z'
    });

    const fallbackSnapshotPublished = repository.publishCandidate({
      candidateRelationshipSnapshot: {
        unsupported: true
      },
      candidateVersionId: 'candidate-1',
      datasetVersionId: 'dataset-1b',
      publishedAt: '2026-03-15T12:11:00.000Z',
      publishedFromRefreshRunId: 'refresh-1',
      sourceCutoffAt: '2026-03-15T12:01:00.000Z'
    });
    assert.deepEqual(
      fallbackSnapshotPublished.relationshipSnapshot,
      repository.getCandidateVersion('candidate-1').relationshipSnapshot
    );

    repository.updatePublishedDataset('dataset-1', {
      publicationStatus: 'active'
    });
    repository.updatePublishedDataset('dataset-1', {
      publicationStatus: 'last_known_good'
    });
    const supersededSeed = repository.seedPublishedDataset({
      datasetVersionId: 'dataset-superseded-object-snapshot',
      publicationStatus: 'superseded',
      publishedAt: '2026-03-15T11:30:00.000Z',
      publishedFromRefreshRunId: 'refresh-1',
      relationshipSnapshot: {
        unsupported: true
      },
      sourceCutoffAt: '2026-03-15T11:25:00.000Z',
      stalenessDeadlineAt: '2026-03-16T11:30:00.000Z'
    });
    assert.deepEqual(supersededSeed.relationshipSnapshot, []);

    const defaultSeed = repository.seedPublishedDataset({
      datasetVersionId: 'dataset-seed-defaults',
      publishedAt: '2026-03-15T11:45:00.000Z',
      publishedFromRefreshRunId: 'refresh-1',
      sourceCutoffAt: '2026-03-15T11:40:00.000Z',
      stalenessDeadlineAt: '2026-03-16T11:45:00.000Z'
    });
    assert.equal(defaultSeed.publicationStatus, 'active');
    assert.deepEqual(defaultSeed.relationshipSnapshot, []);

    db.prepare(`
      UPDATE dataset_refresh_published_versions
      SET relationship_snapshot = ?
      WHERE dataset_version_id = ?
    `).run('{"snapshot":"not-array"}', 'dataset-superseded-object-snapshot');
    assert.deepEqual(repository.getDatasetById('dataset-superseded-object-snapshot').relationshipSnapshot, []);

    assert.throws(
      () => repository.updatePublishedDataset('missing-dataset', {}),
      /No published validation dataset exists/
    );

    db.prepare('DELETE FROM dataset_refresh_published_versions').run();

    assert.throws(
      () => repository.getCurrentDatasetOrThrow(),
      /No published validation dataset exists for the current active slot/
    );
  } finally {
    db.close();
  }
});

test('sqlite-backed dataset-version repository publishCandidate falls back to empty snapshot when candidate lookup returns null at publish time', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const clock = {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    };

    const repository = createDatasetVersionRepository({
      clock,
      db,
      maxDatasetStalenessHours: 24
    });
    const refreshRunRepository = createRefreshRunRepository({ db });

    refreshRunRepository.createRun({
      activeDatasetStateAfterRun: 'last_known_good',
      activeDatasetVersionAfterRun: repository.getCurrentDatasetOrThrow().datasetVersionId,
      actualStartAt: '2026-03-15T12:00:00.000Z',
      refreshRunId: 'refresh-nullish-fallback',
      runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
      scheduledStartAt: '2026-03-15T12:00:00.000Z',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z',
      triggerType: 'scheduled_daily'
    });

    repository.createCandidateVersion({
      appliedAt: '2026-03-15T12:00:00.000Z',
      candidateVersionId: 'candidate-nullish-fallback',
      changeRecordCount: 1,
      integrityStatus: 'passed',
      refreshRunId: 'refresh-nullish-fallback',
      relationshipSnapshot: [
        {
          playerAId: '8478402',
          playerBId: '8477934',
          relationshipId: '8478402::8477934::22::2025-2026::2025021001::regular_season',
          supportingGameId: '2025021001',
          supportingGameType: 'regular_season',
          supportingSeasonLabel: '2025-2026',
          supportingTeamId: '22'
        }
      ],
      sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
      sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
      validationStatus: 'validated'
    });

    const originalGetCandidateVersion = repository.getCandidateVersion;
    repository.getCandidateVersion = () => null;

    try {
      const published = repository.publishCandidate({
        candidateVersionId: 'candidate-nullish-fallback',
        datasetVersionId: 'dataset-nullish-fallback',
        publishedAt: '2026-03-15T12:05:00.000Z',
        publishedFromRefreshRunId: 'refresh-nullish-fallback',
        sourceCutoffAt: '2026-03-15T12:05:00.000Z'
      });

      assert.deepEqual(published.relationshipSnapshot, []);
    } finally {
      repository.getCandidateVersion = originalGetCandidateVersion;
    }
  } finally {
    db.close();
  }
});

test('sqlite-backed dataset-version repository can keep refresh snapshots out of SQLite while hydrating the active dataset from the graph snapshot provider', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const clock = {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    };
    const activeGraphSnapshot = [
      {
        playerAId: '8477934',
        playerBId: '8478402',
        relationshipId: '8477934::8478402::22::2025-2026::2025021001::regular_season',
        supportingGameId: '2025021001',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    ];

    const repository = createDatasetVersionRepository({
      clock,
      db,
      loadCurrentRelationshipSnapshot: () => activeGraphSnapshot,
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    const refreshRunRepository = createRefreshRunRepository({ db });

    refreshRunRepository.createRun({
      activeDatasetStateAfterRun: 'last_known_good',
      activeDatasetVersionAfterRun: repository.getCurrentDatasetOrThrow().datasetVersionId,
      actualStartAt: '2026-03-15T12:00:00.000Z',
      refreshRunId: 'refresh-metadata-only',
      runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
      scheduledStartAt: '2026-03-15T12:00:00.000Z',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z',
      triggerType: 'scheduled_daily'
    });

    const candidate = repository.createCandidateVersion({
      appliedAt: '2026-03-15T12:00:00.000Z',
      candidateVersionId: 'candidate-metadata-only',
      changeRecordCount: 1,
      integrityStatus: 'passed',
      refreshRunId: 'refresh-metadata-only',
      relationshipSnapshot: activeGraphSnapshot,
      sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
      sourceWindowStartAt: '2026-03-15T00:00:00.000Z',
      validationStatus: 'validated'
    });
    assert.deepEqual(candidate.relationshipSnapshot, activeGraphSnapshot);

    repository.publishCandidate({
      candidateVersionId: 'candidate-metadata-only',
      datasetVersionId: 'dataset-metadata-only',
      publishedAt: '2026-03-15T12:05:00.000Z',
      publishedFromRefreshRunId: 'refresh-metadata-only',
      sourceCutoffAt: '2026-03-15T12:05:00.000Z'
    });

    const storedCandidateSnapshot = db.prepare(`
      SELECT relationship_snapshot
      FROM dataset_refresh_candidate_versions
      WHERE candidate_version_id = ?
    `).get('candidate-metadata-only');
    const storedPublishedSnapshot = db.prepare(`
      SELECT relationship_snapshot
      FROM dataset_refresh_published_versions
      WHERE dataset_version_id = ?
    `).get('dataset-metadata-only');

    assert.equal(storedCandidateSnapshot.relationship_snapshot, '[]');
    assert.equal(storedPublishedSnapshot.relationship_snapshot, '[]');

    const restartedRepository = createDatasetVersionRepository({
      clock,
      db,
      loadCurrentRelationshipSnapshot: () => activeGraphSnapshot,
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    assert.deepEqual(
      restartedRepository.getCurrentDatasetOrThrow().relationshipSnapshot,
      activeGraphSnapshot
    );
  } finally {
    db.close();
  }
});

test('sqlite-backed dataset-version repository falls back safely when current-graph snapshot provider is missing or throws', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const clock = {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    };

    const repositoryWithWarmCache = createDatasetVersionRepository({
      clock,
      db,
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    repositoryWithWarmCache.seedPublishedDataset({
      datasetVersionId: 'dataset-superseded-no-cache',
      publicationStatus: 'superseded',
      publishedAt: '2026-03-15T11:00:00.000Z',
      publishedFromRefreshRunId: 'refresh-superseded',
      relationshipSnapshot: [],
      sourceCutoffAt: '2026-03-15T10:59:00.000Z',
      stalenessDeadlineAt: '2026-03-16T11:00:00.000Z'
    });

    // Recreate repository to ensure current-row resolution executes without an in-memory cache.
    const repositoryWithoutProvider = createDatasetVersionRepository({
      clock,
      db,
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    assert.deepEqual(
      repositoryWithoutProvider.getCurrentDatasetOrThrow().relationshipSnapshot,
      []
    );

    const repositoryWithThrowingProvider = createDatasetVersionRepository({
      clock,
      db,
      loadCurrentRelationshipSnapshot: () => {
        throw new Error('graph snapshot unavailable');
      },
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    assert.deepEqual(
      repositoryWithThrowingProvider.getCurrentDatasetOrThrow().relationshipSnapshot,
      []
    );

    const repositoryWithNonArrayProvider = createDatasetVersionRepository({
      clock,
      db,
      loadCurrentRelationshipSnapshot: () => ({
        relationshipCount: 2
      }),
      maxDatasetStalenessHours: 24,
      persistRelationshipSnapshots: false
    });
    assert.deepEqual(
      repositoryWithNonArrayProvider.getCurrentDatasetOrThrow().relationshipSnapshot,
      []
    );
  } finally {
    db.close();
  }
});

test('sqlite-backed dataset-version repository clone snapshot fallback branch tolerates non-array detection outcomes', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const clock = {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    };
    const repository = createDatasetVersionRepository({
      clock,
      db,
      maxDatasetStalenessHours: 24
    });

    repository.seedPublishedDataset({
      datasetVersionId: 'dataset-clone-snapshot-fallback',
      publicationStatus: 'active',
      publishedAt: '2026-03-15T12:10:00.000Z',
      publishedFromRefreshRunId: 'refresh-clone-snapshot-fallback',
      relationshipSnapshot: [
        {
          canonicalPlayerId: 'player-1'
        }
      ],
      sourceCutoffAt: '2026-03-15T12:05:00.000Z',
      stalenessDeadlineAt: '2026-03-16T12:10:00.000Z'
    });

    const originalArrayIsArray = Array.isArray;
    Array.isArray = () => false;
    try {
      assert.deepEqual(
        repository.getDatasetById('dataset-clone-snapshot-fallback').relationshipSnapshot,
        []
      );
    } finally {
      Array.isArray = originalArrayIsArray;
    }
  } finally {
    db.close();
  }
});

test('sqlite and in-memory refresh-run repositories cover uniqueness, listing, and in-progress branches', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const sqliteRepository = createRefreshRunRepository({ db });

    assert.throws(
      () => sqliteRepository.getRun('missing-run'),
      /No dataset refresh run exists/
    );
    assert.equal(sqliteRepository.findAlertByRunId('missing-run'), null);

    const baseRunInput = {
      activeDatasetStateAfterRun: 'last_known_good',
      activeDatasetVersionAfterRun: 'dataset-1',
      actualStartAt: '2026-03-15T12:00:00.000Z',
      publicationChanged: true,
      publicationOutcomeReason: 'published',
      refreshRunId: 'refresh-1',
      runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
      scheduledStartAt: '2026-03-15T12:00:00.000Z',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z',
      triggerType: 'scheduled_daily'
    };

    const run = sqliteRepository.createRun(baseRunInput);
    assert.equal(sqliteRepository.findInProgressRun().refreshRunId, run.refreshRunId);

    assert.throws(
      () =>
        sqliteRepository.createRun({
          ...baseRunInput,
          refreshRunId: 'refresh-2'
        }),
      (error) => error.errorCode === 'dataset_refresh_slot_already_started'
    );

    assert.throws(
      () =>
        sqliteRepository.createRun({
          ...baseRunInput,
          scheduledStartAt: '2026-03-15T13:00:00.000Z',
          sourceCutoffAt: '2026-03-15T13:00:00.000Z'
        }),
      /UNIQUE constraint failed/
    );

    const alert = sqliteRepository.createAlert({
      activeDatasetVersionAtAlert: 'dataset-1',
      alertType: 'fetch_failure',
      raisedAt: '2026-03-15T12:01:00.000Z',
      refreshRunId: run.refreshRunId,
      summary: 'fetch failed'
    });

    assert.equal(sqliteRepository.findAlertByRunId(run.refreshRunId).alertId, alert.alertId);
    assert.equal(sqliteRepository.hasOpenAlertForRunId(run.refreshRunId), true);
    assert.equal(sqliteRepository.listAlerts().length, 1);
    assert.equal(sqliteRepository.listRuns().length, 1);

    sqliteRepository.resolveAllOpenAlerts();
    assert.equal(sqliteRepository.hasOpenAlertForRunId(run.refreshRunId), false);

    sqliteRepository.updateRun(run.refreshRunId, {
      completedAt: '2026-03-15T12:10:00.000Z',
      runStatus: DAILY_REFRESH_RUN_STATUSES.PUBLISHED
    });

    assert.equal(sqliteRepository.findInProgressRun(), null);

    const inMemoryRepository = createRefreshRunRepository();
    inMemoryRepository.createRun({
      activeDatasetStateAfterRun: 'last_known_good',
      activeDatasetVersionAfterRun: 'dataset-memory',
      actualStartAt: '2026-03-15T12:00:00.000Z',
      refreshRunId: 'refresh-memory',
      runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
      scheduledStartAt: '2026-03-15T12:00:00.000Z',
      sourceCutoffAt: '2026-03-15T12:00:00.000Z',
      triggerType: 'scheduled_daily'
    });

    assert.equal(inMemoryRepository.findInProgressRun().refreshRunId, 'refresh-memory');

    inMemoryRepository.createAlert({
      activeDatasetVersionAtAlert: 'dataset-memory',
      alertId: 'alert-memory',
      alertStatus: REFRESH_FAILURE_ALERT_STATUSES.RESOLVED,
      alertType: 'fetch_failure',
      raisedAt: '2026-03-15T12:01:00.000Z',
      refreshRunId: 'refresh-memory',
      summary: 'resolved alert'
    });
    assert.equal(inMemoryRepository.hasOpenAlertForRunId('refresh-memory'), false);

    inMemoryRepository.updateRun('refresh-memory', {
      runStatus: DAILY_REFRESH_RUN_STATUSES.PUBLISHED
    });
    assert.equal(inMemoryRepository.findInProgressRun(), null);
  } finally {
    db.close();
  }
});
