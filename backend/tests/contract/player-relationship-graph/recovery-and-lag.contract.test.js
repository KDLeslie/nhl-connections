/* Purpose: Verify UC-37 retry and degraded-indexing contract behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createFailureRelationshipBatch,
  createLagRelationshipBatch
} from '../../helpers/graph-fixtures.js';
import {
  getGraphIngestionBatchStatus,
  getValidationPlayerRelationship,
  postGraphIngestionBatch,
  postGraphRetryFailures,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('failed relationship writes stay operator-visible and can be retried to completion', async () => {
  const graphFailureModesByGameId = {
    'game-fail-1': 'write_failure'
  };
  const { app } = createTestApp({
    testControls: {
      graphFailureModesByGameId
    }
  });
  const server = await startTestServer(app);

  try {
    const payload = createFailureRelationshipBatch();
    await postGraphIngestionBatch(server.baseUrl, payload, adminHeaders());
    const beforeRetry = await getGraphIngestionBatchStatus(
      server.baseUrl,
      payload.batchId,
      adminHeaders()
    );

    delete graphFailureModesByGameId['game-fail-1'];

    const retry = await postGraphRetryFailures(
      server.baseUrl,
      payload.batchId,
      {
        retryMode: 'all_pending'
      },
      adminHeaders()
    );
    const afterRetry = await getGraphIngestionBatchStatus(
      server.baseUrl,
      payload.batchId,
      adminHeaders()
    );
    const recoveredRelationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8476454'
      },
      backendServiceHeaders()
    );

    assert.equal(beforeRetry.status, 200);
    assert.equal(beforeRetry.body.processingStatus, 'awaiting_recovery');
    assert.equal(beforeRetry.body.failedRecords[0].retryStatus, 'pending');

    assert.equal(retry.status, 202);
    assert.equal(retry.body.retryStarted, true);
    assert.equal(retry.body.targetRecordCount, 1);
    assert.equal(retry.body.postRetryStatus, 'completed');
    assert.equal(retry.body.unresolvedRecordsRemain, false);

    assert.equal(afterRetry.status, 200);
    assert.equal(afterRetry.body.processingStatus, 'completed');
    assert.equal(afterRetry.body.failedRecordCount, 0);
    assert.equal(recoveredRelationship.body.relationshipFound, true);
  } finally {
    await server.close();
  }
});

test('lagged batches expose last-query-ready status until indexing catch-up completes', async () => {
  const graphLagBatchIds = {
    'batch-lag': true
  };
  const { app, context } = createTestApp({
    testControls: {
      graphLagBatchIds
    }
  });
  const server = await startTestServer(app);

  try {
    await postGraphIngestionBatch(
      server.baseUrl,
      createFailureRelationshipBatch(),
      adminHeaders()
    );

    const lagPayload = createLagRelationshipBatch();
    await postGraphIngestionBatch(server.baseUrl, lagPayload, adminHeaders());

    const laggedStatus = await getGraphIngestionBatchStatus(
      server.baseUrl,
      lagPayload.batchId,
      adminHeaders()
    );
    const laggedQuery = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8483512'
      },
      backendServiceHeaders()
    );

    assert.equal(laggedStatus.status, 200);
    assert.equal(laggedStatus.body.processingStatus, 'degraded_indexing');
    assert.equal(laggedStatus.body.validationReadMode, 'last_query_ready_state');
    assert.equal(laggedStatus.body.lagIncidentOpen, true);
    assert.equal(laggedQuery.body.relationshipFound, false);
    assert.equal(laggedQuery.body.queryReadMode, 'last_query_ready_state');

    context.jobs.graphIndexMonitorJob.resolveLag(lagPayload.batchId);

    const resolvedStatus = await getGraphIngestionBatchStatus(
      server.baseUrl,
      lagPayload.batchId,
      adminHeaders()
    );
    const resolvedQuery = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8483512'
      },
      backendServiceHeaders()
    );

    assert.equal(resolvedStatus.body.processingStatus, 'completed');
    assert.equal(resolvedStatus.body.validationReadMode, 'current_query_ready_state');
    assert.equal(resolvedStatus.body.lagIncidentOpen, false);
    assert.equal(resolvedQuery.body.relationshipFound, true);
    assert.equal(resolvedQuery.body.queryReadMode, 'current_query_ready_state');
  } finally {
    await server.close();
  }
});
