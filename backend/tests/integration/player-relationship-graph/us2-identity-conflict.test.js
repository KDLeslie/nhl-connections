/* Purpose: Verify identity conflicts are isolated while unaffected graph writes continue. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adminHeaders,
  createConflictRelationshipBatch
} from '../../helpers/graph-fixtures.js';
import {
  getGraphIngestionBatchStatus,
  postGraphIngestionBatch,
  startTestServer
} from '../../helpers/http.js';
import { createTestApp } from '../../helpers/test-app.js';

test('conflicted identities stay out of the active graph and unaffected writes remain available', async () => {
  const { app, context } = createTestApp();
  const server = await startTestServer(app);

  try {
    const payload = createConflictRelationshipBatch();
    await postGraphIngestionBatch(server.baseUrl, payload, adminHeaders());

    const status = await getGraphIngestionBatchStatus(
      server.baseUrl,
      payload.batchId,
      adminHeaders()
    );
    const players = context.graph.repository.listCanonicalPlayers();
    const relationships = context.graph.repository.listRelationships({
      includeInactive: false,
      readMode: 'current_query_ready_state'
    });

    assert.equal(status.body.processingStatus, 'awaiting_recovery');
    assert.equal(players.some((player) => player.canonicalPlayerId === 'duplicate-8478402'), false);
    assert.equal(relationships.length, 1);
    assert.deepEqual(
      relationships[0],
      {
        batchId: 'batch-conflict',
        lastQueryReadyAt: status.body.queryReadyAt,
        lastValidatedFromSourceAt: status.body.queryReadyAt,
        playerAId: '8475786',
        playerBId: '8476454',
        relationshipId: '8475786::8476454::22::2025-2026::2025021023::regular_season',
        relationshipStatus: 'active',
        sourceSnapshotId: 'snapshot-conflict',
        supportingGameId: '2025021023',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }
    );
  } finally {
    await server.close();
  }
});
