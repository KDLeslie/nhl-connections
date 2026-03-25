/* Purpose: Verify UC-41 outages do not alter previously matched requests or their match associations. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchmakingRequest, postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('existing matched requests remain intact while new matchmaking is unavailable', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const left = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    const right = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);
    harness.context.concurrentMatchmaking.controls.setUnavailable();

    const leftStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      left.body.requestId,
      harness.registeredHeaders
    );
    const rightStatus = await getMatchmakingRequest(
      harness.server.baseUrl,
      right.body.requestId,
      harness.opponentHeaders
    );

    assert.equal(leftStatus.body.status, 'matched');
    assert.equal(rightStatus.body.status, 'matched');
    assert.equal(leftStatus.body.matchId, rightStatus.body.matchId);
  } finally {
    await harness.close();
  }
});
