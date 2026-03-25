/* Purpose: Verify UC-41 operational-summary contract exposes availability, queue, latency, and reliability fields. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingOperationalSummary,
  postMatchmakingRequest
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('GET /api/matchmaking/operational-summary returns quality and operational fields for admins', async () => {
  const harness = await createMatchmakingHarness();

  try {
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);

    const response = await getMatchmakingOperationalSummary(
      harness.server.baseUrl,
      harness.adminHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.availabilityMode, 'available');
    assert.equal(response.body.capacityTrigger, 'none');
    assert.equal(typeof response.body.p95AssignmentLatencySeconds, 'number');
    assert.equal(typeof response.body.p95QueueWaitSeconds, 'number');
    assert.equal(response.body.normalLoadFailureRateLimitPercent, 1);
    assert.equal(typeof response.body.normalLoadFailureRateCompliant, 'boolean');
  } finally {
    await harness.close();
  }
});
