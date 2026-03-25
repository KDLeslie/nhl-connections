/* Purpose: Verify UC-41 terminal duplicate submissions reflect the canonical terminal outcome instead of reopening processing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchmakingRequest } from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('a duplicate submitted during terminal reflection returns the same matched request outcome', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const first = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    await postMatchmakingRequest(harness.server.baseUrl, {}, harness.opponentHeaders);
    const duplicate = await postMatchmakingRequest(
      harness.server.baseUrl,
      {},
      harness.registeredHeaders
    );

    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.requestId, first.body.requestId);
    assert.equal(duplicate.body.status, 'matched');
  } finally {
    await harness.close();
  }
});
