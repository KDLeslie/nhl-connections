/* Purpose: Verify UC-41 assignment selection wins over expiry when the request is selected before expiry evaluation in the same cycle. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchmakingRequest, postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('a near-expiry queued request is matched when selection happens before expiry evaluation', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const first = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    harness.clock.advanceByMilliseconds(299000);
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);

    const firstStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      first.body.requestId,
      harness.registeredHeaders
    );

    assert.equal(firstStatus.body.status, 'matched');
    assert.equal(typeof firstStatus.body.matchId, 'string');
  } finally {
    await harness.close();
  }
});
