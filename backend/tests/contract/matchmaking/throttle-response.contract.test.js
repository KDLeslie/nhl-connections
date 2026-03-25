/* Purpose: Verify UC-41 throttled-request responses include status, reason, and retry-after guidance. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('capacity-controlled throttling returns the documented response schema', async () => {
  const harness = await createMatchmakingHarness({
    testControls: {
      matchmakingThrottleThreshold: 0
    }
  });

  try {
    harness.context.concurrentMatchmaking.controls.setCapacityControlled();

    const response = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);

    assert.equal(response.status, 503);
    assert.equal(response.body.status, 'throttled');
    assert.equal(response.body.reason, 'high_demand_throttled');
    assert.equal(response.body.retryAfterSeconds, 30);
  } finally {
    await harness.close();
  }
});
