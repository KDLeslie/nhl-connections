/* Purpose: Verify UC-38 external scheduler slot timing, retry behavior, overlap skipping, and failure alerting. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMostRecentSlotAtOrBefore,
  createExternalDatasetRefreshScheduler,
  formatSchedulerLogMessage
} from '../../src/jobs/datasetRefresh/externalDatasetRefreshScheduler.js';

function createJsonResponse(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return JSON.stringify(payload);
    }
  };
}

function createNoopLogger() {
  return {
    error() {},
    info() {},
    warn() {}
  };
}

function createCapturedSchedulerLogger() {
  const error = [];
  const info = [];
  const warn = [];

  return {
    error,
    info,
    logger: {
      error(message) {
        error.push(message);
      },
      info(message) {
        info.push(message);
      },
      warn(message) {
        warn.push(message);
      }
    },
    warn
  };
}

test('scheduler computes daily slots at fixed UTC hour boundaries', () => {
  assert.equal(
    computeMostRecentSlotAtOrBefore({
      now: new Date('2026-03-16T12:30:00.000Z'),
      triggerHourUtc: 9
    }).toISOString(),
    '2026-03-16T09:00:00.000Z'
  );
  assert.equal(
    computeMostRecentSlotAtOrBefore({
      now: new Date('2026-03-16T08:30:00.000Z'),
      triggerHourUtc: 9
    }).toISOString(),
    '2026-03-15T09:00:00.000Z'
  );
});

test('scheduler uses the default clock fallback when no clock is provided', () => {
  const scheduler = createExternalDatasetRefreshScheduler({
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    logger: createNoopLogger()
  });

  const nextSlotIso = scheduler.getNextScheduledSlotIso();
  assert.equal(Number.isNaN(Date.parse(nextSlotIso)), false);
});

test('scheduler log formatter supports plain and detailed messages', () => {
  assert.equal(
    formatSchedulerLogMessage('plain message'),
    'plain message'
  );
  assert.equal(
    formatSchedulerLogMessage('detailed message', {
      attempt: 2
    }),
    'detailed message {"attempt":2}'
  );
});

test('startup catch-up triggers the most recent slot and inspects run outcome', async () => {
  const calls = [];
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 3,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async (url, options = {}) => {
      calls.push({
        body: options.body ?? null,
        headers: options.headers ?? {},
        method: options.method ?? 'GET',
        url
      });
      if (url.endsWith('/api/admin/dataset-refresh/runs')) {
        return createJsonResponse(202, {
          refreshRunId: 'refresh-1'
        });
      }
      return createJsonResponse(200, {
        runStatus: 'published'
      });
    },
    logger: createNoopLogger()
  });

  await scheduler.runStartupCatchup();

  assert.equal(calls.length, 2);
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers['x-player-role'], 'backend_service');
  assert.equal(calls[0].headers['x-internal-caller-secret'], 'scheduler-secret');
  assert.deepEqual(JSON.parse(calls[0].body), {
    scheduledStartAt: '2026-03-16T09:00:00.000Z',
    sourceCutoffAt: '2026-03-16T09:00:00.000Z',
    triggerType: 'scheduled'
  });
  assert.equal(calls[1].method, 'GET');
  assert.equal(calls[1].url.endsWith('/api/admin/dataset-refresh/runs/refresh-1'), true);
});

test('scheduler skips overlapping slots, alerts once, and does not repeat the same slot', async () => {
  let fetchCount = 0;
  const alerts = [];
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 3,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      fetchCount += 1;
      return createJsonResponse(409, {
        errorCode: 'dataset_refresh_run_in_progress'
      });
    },
    logger: createNoopLogger(),
    notifyAlert: (alert) => {
      alerts.push(alert);
    }
  });

  await scheduler.runTickNow();
  await scheduler.runTickNow();

  assert.equal(fetchCount, 1);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventType, 'refresh_slot_skipped_overlap');
});

test('scheduler retries trigger failures with backoff and alerts after retry exhaustion', async () => {
  let fetchCount = 0;
  const delays = [];
  const alerts = [];
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 3,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      fetchCount += 1;
      throw new Error('network down');
    },
    logger: createNoopLogger(),
    notifyAlert: (alert) => {
      alerts.push(alert);
    },
    wait: async (milliseconds) => {
      delays.push(milliseconds);
    }
  });

  await scheduler.runTickNow();

  assert.equal(fetchCount, 3);
  assert.deepEqual(delays, [1000, 2000]);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventType, 'refresh_trigger_failed_after_retries');
});

test('scheduler default waiter executes during retry backoff', async () => {
  let fetchCount = 0;
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 2,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 0,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => {
      fetchCount += 1;
      if (fetchCount === 1) {
        throw new Error('transient network error');
      }
      return createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      });
    },
    logger: createNoopLogger()
  });

  await scheduler.runTickNow();

  assert.equal(fetchCount, 2);
});

test('scheduler covers non-retryable message mapping and missing logger.error branch', async () => {
  const jsonMessageAlerts = [];
  const schedulerWithJsonMessage = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(400, {
        message: 'json error message'
      }),
    logger: createNoopLogger(),
    notifyAlert: (alert) => {
      jsonMessageAlerts.push(alert);
    }
  });

  await schedulerWithJsonMessage.runTickNow();
  assert.equal(jsonMessageAlerts.length, 1);
  assert.equal(jsonMessageAlerts[0].message.includes('json error message'), true);

  const httpFallbackAlerts = [];
  const schedulerWithHttpFallback = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-17T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () => ({
      ok: false,
      status: 400,
      async text() {
        return undefined;
      }
    }),
    logger: {
      info() {},
      warn() {}
    },
    notifyAlert: (alert) => {
      httpFallbackAlerts.push(alert);
    }
  });

  await schedulerWithHttpFallback.runTickNow();
  assert.equal(httpFallbackAlerts.length, 1);
  assert.equal(httpFallbackAlerts[0].message.includes('HTTP 400'), true);
});

test('scheduler alerts when a triggered run finishes with a terminal failed status', async () => {
  const alerts = [];
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-16T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 3,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async (url) => {
      if (url.endsWith('/api/admin/dataset-refresh/runs')) {
        return createJsonResponse(202, {
          refreshRunId: 'refresh-failure'
        });
      }
      return createJsonResponse(200, {
        runStatus: 'failed_fetch'
      });
    },
    logger: createNoopLogger(),
    notifyAlert: (alert) => {
      alerts.push(alert);
    }
  });

  await scheduler.runTickNow();

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventType, 'refresh_run_failed');
});

test('scheduler logs pruning completion warnings when cleanup reports non-fatal errors', async () => {
  const { info, logger, warn } = createCapturedSchedulerLogger();
  let pruneCalls = 0;
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-18T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger,
    snapshotPruningService: {
      async prune() {
        pruneCalls += 1;
        return {
          candidatesPruned: 2,
          errorsDuringCleanup: ['vacuum warning'],
          publishedPruned: 1,
          reclaimedBytes: 10 * 1024 * 1024
        };
      }
    }
  });

  await scheduler.runTickNow();

  assert.equal(pruneCalls, 1);
  assert.equal(
    info.some((entry) => entry.includes('Daily snapshot pruning completed')),
    true
  );
  assert.equal(
    warn.some((entry) => entry.includes('Pruning completed with warnings')),
    true
  );
});

test('scheduler handles pruning failure and alert-delivery failure without throwing', async () => {
  const alerts = [];
  const { error, logger } = createCapturedSchedulerLogger();
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-19T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger,
    notifyAlert: async (payload) => {
      alerts.push(payload);
      throw 'smtp-down';
    },
    snapshotPruningService: {
      async prune() {
        throw 'prune-broke';
      }
    }
  });

  await scheduler.runTickNow();

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].eventType, 'snapshot_pruning_failed');
  assert.equal(alerts[0].message.includes('prune-broke'), true);
  assert.equal(
    error.some((entry) => entry.includes('Daily snapshot pruning failed')),
    true
  );
  assert.equal(
    error.some((entry) => entry.includes('Failed to deliver scheduler alert email.')),
    true
  );
});

test('scheduler skips second same-day prune when tick runs again for an already-handled slot', async () => {
  let pruneCalls = 0;
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-20T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger: createNoopLogger(),
    snapshotPruningService: {
      async prune() {
        pruneCalls += 1;
        return {
          candidatesPruned: 0,
          publishedPruned: 0,
          reclaimedBytes: 0
        };
      }
    }
  });

  await scheduler.runTickNow();
  await scheduler.runTickNow();

  assert.equal(pruneCalls, 1);
});

test('scheduler handles prune failure with Error when pruning alert integration is disabled', async () => {
  const { error, logger } = createCapturedSchedulerLogger();
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-21T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger,
    snapshotPruningService: {
      async prune() {
        throw new Error('prune-error-object');
      }
    }
  });

  await scheduler.runTickNow();

  assert.equal(
    error.some((entry) => entry.includes('Daily snapshot pruning failed')),
    true
  );
  assert.equal(
    error.some((entry) => entry.includes('prune-error-object')),
    true
  );
});

test('scheduler stringifies Error-based pruning alert delivery failures', async () => {
  const { error, logger } = createCapturedSchedulerLogger();
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-22T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger,
    notifyAlert: async () => {
      throw new Error('smtp-error-object');
    },
    snapshotPruningService: {
      async prune() {
        throw new Error('prune-error-object');
      }
    }
  });

  await scheduler.runTickNow();

  assert.equal(
    error.some((entry) => entry.includes('Failed to deliver scheduler alert email.')),
    true
  );
  assert.equal(
    error.some((entry) => entry.includes('smtp-error-object')),
    true
  );
});

test('scheduler catches synchronous pruning-alert notifier failures', async () => {
  const { error, logger } = createCapturedSchedulerLogger();
  const scheduler = createExternalDatasetRefreshScheduler({
    clock: {
      now: () => new Date('2026-03-23T12:30:00.000Z')
    },
    config: {
      baseUrl: 'http://127.0.0.1:3100',
      internalCallerSecret: 'scheduler-secret',
      maxTriggerRetries: 1,
      pollIntervalMs: 60000,
      retryBaseDelayMs: 1000,
      startupCatchupEnabled: true,
      triggerHourUtc: 9
    },
    fetchImplementation: async () =>
      createJsonResponse(409, {
        errorCode: 'dataset_refresh_slot_already_started'
      }),
    logger,
    notifyAlert() {
      throw new Error('sync-alert-failure');
    },
    snapshotPruningService: {
      async prune() {
        throw 'prune-failure-for-sync-alert-path';
      }
    }
  });

  await scheduler.runTickNow();

  assert.equal(
    error.some((entry) => entry.includes('Failed to deliver scheduler alert email.')),
    true
  );
  assert.equal(
    error.some((entry) => entry.includes('sync-alert-failure')),
    true
  );
});
