/* Purpose: Validate UC-42 unauthorized and forbidden access rules for sync subscriptions and diagnostics endpoints. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getJson } from '../../helpers/http.js';
import { createMockRequest } from '../../helpers/mock-http.js';
import { createUc42SyncHarness } from '../../helpers/uc42-sync-harness.js';

test('sync diagnostics and incidents reject unauthorized or forbidden requests', async () => {
  const harness = createUc42SyncHarness();

  const unauthorizedDiagnostics = await getJson(
    harness.app,
    `/api/matches/${harness.fixture.matchId}/sync-diagnostics`
  );
  const forbiddenIncidents = await getJson(
    harness.app,
    `/api/matches/${harness.fixture.matchId}/sync-incidents`,
    harness.fixture.registeredHeaders
  );

  assert.equal(unauthorizedDiagnostics.status, 401);
  assert.equal(forbiddenIncidents.status, 403);
});

test('sync channel registration rejects non-participants', () => {
  const harness = createUc42SyncHarness();
  const request = createMockRequest({
    headers: harness.fixture.wrongParticipantHeaders,
    method: 'GET',
    url: `/match/${harness.fixture.matchId}/sync`
  });
  request.params = {
    matchId: harness.fixture.matchId
  };
  request.query = {};

  assert.throws(
    () => harness.services.syncChannelRouter.registerMatchChannel(request),
    /active match participants/i
  );
});
