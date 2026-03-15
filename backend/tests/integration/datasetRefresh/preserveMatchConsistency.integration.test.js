/* Purpose: Verify UC-38 keeps active matches pinned while new matches adopt a freshly published dataset. */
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
  getActiveValidationDataset,
  postDatasetRefreshRun,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('existing matches keep their bound version while new matches adopt the newly published dataset', async () => {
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
    datasetVersionId: 'dataset-before-overlap',
    relationshipSnapshot: [],
    sourceCutoffAt: '2026-03-14T00:00:00.000Z'
  });
  const server = await startTestServer(app);

  try {
    const originalBinding = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-overlap-1',
        requestContext: 'new_match'
      },
      backendServiceHeaders()
    );

    const accepted = await postDatasetRefreshRun(
      server.baseUrl,
      createScheduledRefreshPayload(),
      adminHeaders()
    );

    const preservedBinding = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-overlap-1',
        requestContext: 'active_match'
      },
      backendServiceHeaders()
    );
    const newMatchBinding = await getActiveValidationDataset(
      server.baseUrl,
      {
        matchId: 'match-overlap-2',
        requestContext: 'new_match'
      },
      backendServiceHeaders()
    );

    assert.equal(originalBinding.body.datasetVersionId, 'dataset-before-overlap');
    assert.equal(preservedBinding.body.datasetVersionId, 'dataset-before-overlap');
    assert.equal(preservedBinding.body.bindingPreserved, true);
    assert.equal(newMatchBinding.body.datasetVersionId, `dataset-${accepted.body.refreshRunId}`);
    assert.equal(newMatchBinding.body.bindingPreserved, false);
  } finally {
    await server.close();
  }
});

