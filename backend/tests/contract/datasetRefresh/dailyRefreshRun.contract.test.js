/* Purpose: Verify the UC-38 start-refresh and status contracts for successful and validated requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createScheduledRefreshPayload,
  createSourceRecord,
  seedPublishedDataset
} from '../../helpers/dataset-refresh-fixtures.js';
import {
  getDatasetRefreshRunStatus,
  postDatasetRefreshRun,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('scheduled refresh start returns 202 Accepted and status exposes the published-run contract', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: [createSourceRecord()]
      }
    }
  });
  seedPublishedDataset(context, {
    sourceCutoffAt: '2026-03-14T00:00:00.000Z'
  });
  const server = await startTestServer(app);

  try {
    const accepted = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload(),
      adminHeaders()
    );
    const status = await getDatasetRefreshRunStatus(
      server.baseUrl,
      accepted.body.refreshRunId,
      backendServiceHeaders()
    );

    assert.equal(accepted.status, 202);
    assert.equal(accepted.body.acceptedForProcessing, true);
    assert.equal(accepted.body.runStatus, 'scheduled');
    assert.equal(accepted.body.sourceCutoffAt, '2026-03-15T12:00:00.000Z');

    assert.equal(status.status, 200);
    assert.equal(status.body.runStatus, 'published');
    assert.equal(status.body.publicationChanged, true);
    assert.equal(status.body.activeDatasetStateAfterRun, 'newly_published');
    assert.equal(status.body.activeDatasetVersionAfterRun, `dataset-${accepted.body.refreshRunId}`);
    assert.equal(status.body.failureReason, null);
    assert.equal(status.body.alertRaised, false);
    assert.equal(status.body.metPublicationTarget, true);
    assert.equal(status.body.withinFreshnessWindow, true);
  } finally {
    await server.close();
  }
});

test('manual recovery requests are accepted for backend_service callers and validated for cutoff mismatches', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: []
      }
    }
  });
  seedPublishedDataset(context);
  const server = await startTestServer(app);

  try {
    const manualRecovery = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload({
        triggerType: 'manual_recovery'
      }),
      backendServiceHeaders()
    );
    const invalid = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload({
        sourceCutoffAt: '2026-03-15T12:30:00.000Z'
      }),
      adminHeaders()
    );

    assert.equal(manualRecovery.status, 202);
    assert.equal(manualRecovery.body.acceptedForProcessing, true);

    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.errorCode, 'cutoff_must_match_refresh_start');
  } finally {
    await server.close();
  }
});

test('scheduled trigger rejects duplicate slot starts with a conflict response', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: [createSourceRecord()]
      }
    }
  });
  seedPublishedDataset(context, {
    sourceCutoffAt: '2026-03-14T00:00:00.000Z'
  });
  const server = await startTestServer(app);

  try {
    const payload = createScheduledRefreshPayload();
    const first = await postDatasetRefreshRun(
      server.baseUrl,
      payload,
      adminHeaders()
    );
    const duplicate = await postDatasetRefreshRun(
      server.baseUrl,
      payload,
      adminHeaders()
    );

    assert.equal(first.status, 202);
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.errorCode, 'dataset_refresh_slot_already_started');
  } finally {
    await server.close();
  }
});
