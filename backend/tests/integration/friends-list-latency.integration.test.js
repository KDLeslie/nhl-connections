/* Purpose: Verify the UC-21 friends list in-memory path comfortably meets the documented latency target. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getFriendsSummary } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friends list responds within the two-second latency budget', async () => {
  const harness = await createFriendsHarness();

  try {
    const startedAt = Date.now();
    const response = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);
    const elapsedMilliseconds = Date.now() - startedAt;

    assert.equal(response.status, 200);
    assert.equal(elapsedMilliseconds < 2000, true);
  } finally {
    await harness.close();
  }
});

