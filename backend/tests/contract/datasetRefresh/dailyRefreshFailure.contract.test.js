/* Purpose: Verify the UC-38 failed-refresh contract, fallback visibility, and privileged-access errors. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  createScheduledRefreshPayload,
  seedPublishedDataset
} from '../../helpers/dataset-refresh-fixtures.js';
import {
  getDatasetRefreshRunStatus,
  postDatasetRefreshRun,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('failed fetch status exposes fallback visibility and alert state', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        fetchFailuresRemaining: 3,
        records: []
      }
    }
  });
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-safe'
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
      adminHeaders()
    );

    assert.equal(status.status, 200);
    assert.equal(status.body.runStatus, 'failed_fetch');
    assert.equal(status.body.publicationChanged, false);
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-safe');
    assert.equal(status.body.activeDatasetStateAfterRun, 'last_known_good');
    assert.equal(status.body.failureReason, 'source_unavailable_after_retries');
    assert.equal(status.body.alertRaised, true);
  } finally {
    await server.close();
  }
});

test('unknown refresh runs return 404, backend_service calls need the internal secret, and unprivileged callers are rejected', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const missing = await getDatasetRefreshRunStatus(
      server.baseUrl,
      'missing-run',
      adminHeaders()
    );
    const forbidden = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload(),
      {
        'x-player-role': 'guest_user'
      }
    );
    const backendWithoutSecret = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload(),
      {
        'x-player-role': 'backend_service'
      }
    );

    assert.equal(missing.status, 404);
    assert.equal(missing.body.errorCode, 'dataset_refresh_run_not_found');
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'dataset_refresh_forbidden');
    assert.equal(backendWithoutSecret.status, 403);
    assert.equal(backendWithoutSecret.body.errorCode, 'dataset_refresh_forbidden');
  } finally {
    await server.close();
  }
});
