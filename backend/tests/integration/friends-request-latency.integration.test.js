/* Purpose: Verify the UC-21 request-create in-memory path comfortably meets the documented delivery latency target. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postFriendRequest } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend request creation responds within the five-second delivery budget', async () => {
  const harness = await createFriendsHarness();

  try {
    const startedAt = Date.now();
    const response = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );
    const elapsedMilliseconds = Date.now() - startedAt;

    assert.equal(response.status, 201);
    assert.equal(elapsedMilliseconds < 5000, true);
  } finally {
    await harness.close();
  }
});
