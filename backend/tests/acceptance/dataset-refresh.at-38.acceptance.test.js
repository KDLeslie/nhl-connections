/* Purpose: Execute the AT-38 acceptance scenarios as automated backend acceptance tests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createScheduledRefreshPayload,
  createSourceRecord,
  seedPublishedDataset
} from '../helpers/dataset-refresh-fixtures.js';
import {
  getActiveValidationDataset,
  getDatasetRefreshRunStatus,
  postDatasetRefreshRun,
  startTestServer
} from '../helpers/http.js';
import { createFakeClock, createTestApp } from '../helpers/test-app.js';

test('AT-38-01 publishes a new validated dataset after a successful scheduled refresh', async () => {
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
    const accepted = await postDatasetRefreshRun(server.baseUrl, createScheduledRefreshPayload(), adminHeaders());
    const status = await getDatasetRefreshRunStatus(server.baseUrl, accepted.body.refreshRunId, adminHeaders());

    assert.equal(status.body.runStatus, 'published');
    assert.equal(status.body.publicationChanged, true);
    assert.equal(status.body.activeDatasetVersionAfterRun, `dataset-${accepted.body.refreshRunId}`);
  } finally {
    await server.close();
  }
});

test('AT-38-02 retries fetch failures and keeps the last known good dataset active', async () => {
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
    datasetVersionId: 'dataset-at38-safe-fetch'
  });
  const server = await startTestServer(app);

  try {
    const accepted = await postDatasetRefreshRun(server.baseUrl, createScheduledRefreshPayload(), adminHeaders());
    const status = await getDatasetRefreshRunStatus(server.baseUrl, accepted.body.refreshRunId, adminHeaders());

    assert.equal(status.body.runStatus, 'failed_fetch');
    assert.equal(status.body.alertRaised, true);
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-at38-safe-fetch');
  } finally {
    await server.close();
  }
});

test('AT-38-03 blocks publication when integrity checks fail', async () => {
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
    datasetVersionId: 'dataset-at38-safe-integrity'
  });
  const server = await startTestServer(app);

  try {
    const accepted = await postDatasetRefreshRun(server.baseUrl, createScheduledRefreshPayload(), adminHeaders());
    const status = await getDatasetRefreshRunStatus(server.baseUrl, accepted.body.refreshRunId, adminHeaders());

    assert.equal(status.body.runStatus, 'failed_integrity');
    assert.equal(status.body.activeDatasetVersionAfterRun, 'dataset-at38-safe-integrity');
  } finally {
    await server.close();
  }
});

test('AT-38-04 keeps ongoing matches on one version while new matches can adopt a newer published dataset', async () => {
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
    datasetVersionId: 'dataset-at38-overlap',
    relationshipSnapshot: [],
    sourceCutoffAt: '2026-03-14T00:00:00.000Z'
  });
  const server = await startTestServer(app);

  try {
    await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-at38-1',
        requestContext: 'new_match'
      },
      backendServiceHeaders()
    );
    const accepted = await postDatasetRefreshRun(server.baseUrl, createScheduledRefreshPayload(), adminHeaders());
    const activeMatch = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-at38-1',
        requestContext: 'active_match'
      },
      backendServiceHeaders()
    );
    const newMatch = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-at38-2',
        requestContext: 'new_match'
      },
      backendServiceHeaders()
    );

    assert.equal(activeMatch.body.datasetVersionId, 'dataset-at38-overlap');
    assert.equal(newMatch.body.datasetVersionId, `dataset-${accepted.body.refreshRunId}`);
  } finally {
    await server.close();
  }
});

