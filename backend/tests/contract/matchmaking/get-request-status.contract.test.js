/* Purpose: Verify UC-41 request-status contract fields for owners and admins across queued and matched states. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingRequest,
  postMatchmakingRequest
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('GET /api/matchmaking/requests/:requestId returns lifecycle fields for queued requests', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const createResponse = await postMatchmakingRequest(
      harness.server.baseUrl,
      {},
      harness.registeredHeaders
    );
    const statusResponse = await getMatchmakingRequest(
      harness.server.baseUrl,
      createResponse.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(statusResponse.status, 200);
    assert.equal(statusResponse.body.status, 'queued');
    assert.equal(statusResponse.body.eligibleForRetry, false);
    assert.equal(typeof statusResponse.body.expiresAt, 'string');
    assert.equal(typeof statusResponse.body.queuePosition, 'number');
  } finally {
    await harness.close();
  }
});

test('GET /api/matchmaking/requests/:requestId returns match metadata and permits admin reads', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const left = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);

    const adminRead = await getMatchmakingRequest(
      harness.server.baseUrl,
      left.body.requestId,
      harness.adminHeaders
    );

    assert.equal(adminRead.status, 200);
    assert.equal(adminRead.body.status, 'matched');
    assert.equal(typeof adminRead.body.matchId, 'string');
    assert.equal(adminRead.body.eligibleForRetry, false);
  } finally {
    await harness.close();
  }
});
