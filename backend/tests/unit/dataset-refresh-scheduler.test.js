/* Purpose: Verify UC-38 external scheduler slot timing, retry behavior, overlap skipping, and failure alerting. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMostRecentSlotAtOrBefore,
  createExternalDatasetRefreshScheduler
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
