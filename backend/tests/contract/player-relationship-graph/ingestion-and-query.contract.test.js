/* Purpose: Verify the UC-37 ingestion and validation-query contracts for the query-ready happy path. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createValidRelationshipBatch
} from '../../helpers/graph-fixtures.js';
import {
  getGraphIngestionBatchStatus,
  getValidationPlayerRelationship,
  postGraphIngestionBatch,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('batch submission accepts valid records and exposes validation-safe query results once query-ready', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const payload = createValidRelationshipBatch();
    const accepted = await postGraphIngestionBatch(server.baseUrl, payload, adminHeaders());
    const status = await getGraphIngestionBatchStatus(
      server.baseUrl,
      payload.batchId,
      adminHeaders()
    );
    const relationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8478402',
        playerBId: '8477934'
      },
      backendServiceHeaders()
    );

    assert.equal(accepted.status, 202);
    assert.equal(accepted.body.batchId, payload.batchId);
    assert.equal(accepted.body.acceptedForProcessing, true);
    assert.equal(accepted.body.conflictedRecordIsolationEnabled, true);
    assert.equal(accepted.body.submittedRecordCount, 4);

    assert.equal(status.status, 200);
    assert.equal(status.body.processingStatus, 'query_ready');
    assert.equal(status.body.failedRecordCount, 0);
    assert.equal(status.body.successfulRecordCount, 1);
    assert.equal(status.body.validationReadMode, 'current_query_ready_state');
    assert.equal(typeof status.body.queryReadyAt, 'string');

    assert.equal(relationship.status, 200);
    assert.equal(relationship.body.relationshipFound, true);
    assert.equal(relationship.body.queryReadMode, 'current_query_ready_state');
    assert.equal(relationship.body.relationshipEvidence.length, 1);
    assert.deepEqual(relationship.body.relationshipEvidence[0], {
      relationshipId: '8477934::8478402::22::2025-2026::2025021042::regular_season',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    });
  } finally {
    await server.close();
  }
});
