/* Purpose: Verify conflicted identity records are isolated without polluting the active graph contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  backendServiceHeaders,
  createConflictRelationshipBatch
} from '../../helpers/graph-fixtures.js';
import {
  getGraphIngestionBatchStatus,
  getValidationPlayerRelationship,
  postGraphIngestionBatch,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('batch status reports isolated identity conflicts while unaffected relationships remain queryable', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const payload = createConflictRelationshipBatch();
    const accepted = await postGraphIngestionBatch(server.baseUrl, payload, adminHeaders());
    const status = await getGraphIngestionBatchStatus(
      server.baseUrl,
      payload.batchId,
      adminHeaders()
    );
    const unaffectedRelationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8475786',
        playerBId: '8476454'
      },
      backendServiceHeaders()
    );
    const conflictedRelationship = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8478402',
        playerBId: 'duplicate-8478402'
      },
      backendServiceHeaders()
    );

    assert.equal(accepted.status, 202);
    assert.equal(status.status, 200);
    assert.equal(status.body.processingStatus, 'awaiting_recovery');
    assert.equal(status.body.conflictedRecordCount, 1);
    assert.equal(status.body.failedRecordCount, 1);
    assert.equal(status.body.successfulRecordCount, 1);
    assert.equal(status.body.failedRecords.length, 1);
    assert.equal(status.body.failedRecords[0].failureReason, 'identity_conflict');
    assert.equal(status.body.failedRecords[0].retryStatus, 'manual_intervention_required');
    assert.deepEqual(status.body.failedRecords[0].affectedPlayerIds, [
      '8478402',
      'duplicate-8478402'
    ]);

    assert.equal(unaffectedRelationship.status, 200);
    assert.equal(unaffectedRelationship.body.relationshipFound, true);
    assert.equal(conflictedRelationship.status, 200);
    assert.equal(conflictedRelationship.body.relationshipFound, false);
  } finally {
    await server.close();
  }
});
