/* Purpose: Verify UC-37 ingests valid relationship data into query-ready graph state end to end. */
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

test('valid ingestion updates canonical players, teammate edges, and validation queries together', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const payload = createValidRelationshipBatch();
    await postGraphIngestionBatch(server.baseUrl, payload, adminHeaders());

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
    const players = context.graph.repository.listCanonicalPlayers();
    const liveRelationships = context.graph.repository.listRelationships({
      includeInactive: false,
      readMode: 'current_query_ready_state'
    });

    assert.equal(status.body.processingStatus, 'query_ready');
    assert.equal(players.length, 3);
    assert.equal(
      players.some((player) => player.canonicalPlayerId === '8478402' && player.displayName === 'Connor McDavid'),
      true
    );
    assert.equal(liveRelationships.length, 1);
    assert.equal(liveRelationships[0].relationshipStatus, 'active');
    assert.equal(relationship.body.relationshipFound, true);
  } finally {
    await server.close();
  }
});
