/* Purpose: Verify UC-38 retries failed fetches and preserves the last safe dataset on malformed or blocked candidates. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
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

test('fetch retry exhaustion keeps the last known good dataset active and raises an alert', async () => {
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
    datasetVersionId: 'dataset-safe-fetch'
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

    assert.equal(status.body.runStatus, 'failed_fetch');
    assert.equal(status.body.alertRaised, true);
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-safe-fetch');
    assert.equal(
      context.datasetRefresh.repositories.datasetVersionRepository.getCurrentDatasetOrThrow().publicationStatus,
      'last_known_good'
    );
  } finally {
    await server.close();
  }
});

test('malformed source records fail the run before publication and preserve the prior dataset', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: [
          {
            ...createSourceRecord(),
            playerBId: '8477934'
          }
        ]
      }
    }
  });
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-safe-malformed'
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

    assert.equal(status.body.runStatus, 'failed_integrity');
    assert.equal(status.body.failureReason, 'malformed_source_record');
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-safe-malformed');
  } finally {
    await server.close();
  }
});

test('integrity-blocked candidates are not published and the previous dataset remains authoritative', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        forceIntegrityFailure: true,
        records: [createSourceRecord()]
      }
    }
  });
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-safe-integrity'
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

    assert.equal(status.body.runStatus, 'failed_integrity');
    assert.equal(status.body.failureReason, 'candidate_integrity_failed');
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-safe-integrity');
  } finally {
    await server.close();
  }
});

