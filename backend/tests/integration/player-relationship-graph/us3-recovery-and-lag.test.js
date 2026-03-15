/* Purpose: Verify UC-37 recovers failed writes and preserves last-query-ready reads during lag. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createFailureRelationshipBatch,
  createLagRelationshipBatch
} from '../../helpers/graph-fixtures.js';
import {
  getValidationPlayerRelationship,
  postGraphIngestionBatch,
  postGraphRetryFailures,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('partial write recovery preserves successful edges and restores failed ones after retry', async () => {
  const graphFailureModesByGameId = {
    'game-fail-1': 'write_failure'
  };
  const { app, context } = createTestApp({
    testControls: {
      graphFailureModesByGameId
    }
  });
  const server = await startTestServer(app);

  try {
    await postGraphIngestionBatch(server.baseUrl, createFailureRelationshipBatch(), adminHeaders());

    const successfulRelationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8478402',
        playerBId: '8477934'
      },
      backendServiceHeaders()
    );
    const failedRelationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8476454'
      },
      backendServiceHeaders()
    );

    assert.equal(successfulRelationship.body.relationshipFound, true);
    assert.equal(failedRelationship.body.relationshipFound, false);
    assert.equal(context.graph.ingestionService.getBatchStatus('batch-recovery').failedRecords.length, 1);

    delete graphFailureModesByGameId['game-fail-1'];

    await postGraphRetryFailures(
      server.baseUrl,
      'batch-recovery',
      {
        retryMode: 'all_pending'
      },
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

    assert.equal(recoveredRelationship.body.relationshipFound, true);
    assert.equal(context.graph.ingestionService.getBatchStatus('batch-recovery').failedRecords.length, 0);
  } finally {
    await server.close();
  }
});

test('indexing lag keeps validation pinned to the last query-ready snapshot until monitoring resolves it', async () => {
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
    await postGraphIngestionBatch(server.baseUrl, createFailureRelationshipBatch(), adminHeaders());
    await postGraphRetryFailures(
      server.baseUrl,
      'batch-recovery',
      {
        retryMode: 'all_pending'
      },
      adminHeaders()
    );

    await postGraphIngestionBatch(server.baseUrl, createLagRelationshipBatch(), adminHeaders());

    const duringLag = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8483512'
      },
      backendServiceHeaders()
    );

    assert.equal(duringLag.body.relationshipFound, false);
    assert.equal(duringLag.body.queryReadMode, 'last_query_ready_state');

    context.jobs.graphIndexMonitorJob.resolveLag('batch-lag');

    const afterLag = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8483512'
      },
      backendServiceHeaders()
    );

    assert.equal(afterLag.body.relationshipFound, true);
    assert.equal(afterLag.body.queryReadMode, 'current_query_ready_state');
  } finally {
    await server.close();
  }
});
