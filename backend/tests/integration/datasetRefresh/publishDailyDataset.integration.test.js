/* Purpose: Verify UC-38 publishes eligible changes and records no-change successful runs end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  createScheduledRefreshPayload,
  createSourceRecord,
  seedPublishedDataset
} from '../../helpers/dataset-refresh-fixtures.js';
import {
  getActiveValidationDataset,
  getDatasetRefreshRunStatus,
  getValidationPlayerRelationship,
  postDatasetRefreshRun,
  startTestServer
} from '../../helpers/http.js';
import { createFakeClock, createTestApp } from '../../helpers/test-app.js';

test('successful publication includes only changes eligible at refresh start and makes the new dataset authoritative', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: [
          createSourceRecord({
            supportingGameId: '2025021200'
          }),
          createSourceRecord({
            availableAt: '2026-03-15T12:05:00.000Z',
            changedAt: '2026-03-15T12:05:00.000Z',
            playerAId: '8475786',
            playerBId: '8476454',
            supportingGameId: '2025021201'
          })
        ]
      }
    }
  });
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-before-refresh',
    relationshipSnapshot: [],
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
      adminHeaders()
    );
    const activeDataset = context.datasetRefresh.repositories.datasetVersionRepository.getCurrentDatasetOrThrow();
    const validationDataset = await getActiveValidationDataset(
      server.baseUrl,
      {
        requestContext: 'new_match'
      },
      {
        'x-player-role': 'backend_service'
      }
    );
    const relationshipQuery = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8477934',
        playerBId: '8478402'
      },
      {
        'x-player-role': 'backend_service'
      }
    );

    assert.equal(status.body.runStatus, 'published');
    assert.equal(activeDataset.datasetVersionId, `dataset-${accepted.body.refreshRunId}`);
    assert.equal(activeDataset.relationshipSnapshot.length, 1);
    assert.equal(activeDataset.relationshipSnapshot[0].supportingGameId, '2025021200');
    assert.equal(validationDataset.body.datasetVersionId, activeDataset.datasetVersionId);
    assert.equal(relationshipQuery.body.relationshipFound, true);
    assert.equal(relationshipQuery.body.relationshipEvidence[0].supportingGameId, '2025021200');
  } finally {
    await server.close();
  }
});

test('no-change runs complete successfully without creating a replacement dataset version', async () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const { app, context } = createTestApp({
    now: () => clock.now(),
    testControls: {
      datasetRefreshSource: {
        records: [
          createSourceRecord({
            changedAt: '2026-03-14T00:00:00.000Z'
          }),
          createSourceRecord({
            availableAt: '2026-03-15T12:10:00.000Z',
            changedAt: '2026-03-15T12:10:00.000Z',
            supportingGameId: '2025021300'
          })
        ]
      }
    }
  });
  seedPublishedDataset(context, {
    datasetVersionId: 'dataset-still-active',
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
      adminHeaders()
    );
    const activeDataset = context.datasetRefresh.repositories.datasetVersionRepository.getCurrentDatasetOrThrow();

    assert.equal(status.body.runStatus, 'completed_no_change');
    assert.equal(status.body.publicationChanged, false);
    assert.equal(status.body.publicationOutcomeReason, 'no_qualifying_source_changes');
    assert.equal(activeDataset.datasetVersionId, 'dataset-still-active');
  } finally {
    await server.close();
  }
});
