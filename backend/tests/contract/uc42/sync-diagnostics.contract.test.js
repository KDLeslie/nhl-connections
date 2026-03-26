/* Purpose: Validate UC-42 diagnostics endpoints expose threshold policy and incident fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getJson } from '../../helpers/http.js';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('sync diagnostics and incidents endpoints return the documented payload fields', async () => {
  const harness = createUc42SyncHarness();
  harness.services.desyncDetectionService.noteAuthoritativeUpdate({
    authoritativeVersion: 2,
    detectedClientVersion: 1,
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });

  const diagnostics = await getJson(
    harness.app,
    `/api/matches/${harness.fixture.matchId}/sync-diagnostics`,
    harness.fixture.registeredHeaders
  );
  const incidents = await getJson(
    harness.app,
    `/api/matches/${harness.fixture.matchId}/sync-incidents`,
    harness.fixture.adminHeaders
  );

  assert.equal(diagnostics.status, 200);
  assert.equal(diagnostics.body.matchId, harness.fixture.matchId);
  assert.equal(diagnostics.body.persistentDesyncThresholdMs, 3000);
  assert.equal(typeof diagnostics.body.desyncIncidentCount, 'number');
  assert.equal(typeof diagnostics.body.reconnectAttemptCount, 'number');

  assert.equal(incidents.status, 200);
  assert.equal(incidents.body.matchId, harness.fixture.matchId);
  assert.equal(Array.isArray(incidents.body.incidents), true);
  assert.equal(typeof incidents.body.incidents[0].incidentId, 'string');
  assert.equal(typeof incidents.body.incidents[0].playerId, 'string');
  assert.equal(typeof incidents.body.incidents[0].detectedAt, 'string');
});
