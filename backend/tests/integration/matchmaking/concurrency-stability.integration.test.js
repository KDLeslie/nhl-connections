/* Purpose: Verify UC-41 high-concurrency bursts remain crash-free and keep failures bounded under load. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('100 concurrent requests complete without crashes and within the declared envelope', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const headersList = [];
    for (let index = 0; index < 100; index += 1) {
      const seeded = await harness.seedRegisteredPlayer(`stability-${index}`);
      headersList.push(seeded.headers);
    }

    const responses = await Promise.all(
      headersList.map((headers) => postMatchmakingRequest(harness.server.baseUrl, {}, headers))
    );
    const summary = harness.context.concurrentMatchmaking.services.concurrentMatchmakingService.getOperationalSummary();

    assert.equal(responses.length, 100);
    assert.equal(responses.every((response) => response.status === 201 || response.status === 202), true);
    assert.equal(summary.normalLoadFailureRatePercent <= 1, true);
  } finally {
    await harness.close();
  }
});
