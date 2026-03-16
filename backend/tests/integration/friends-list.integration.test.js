/* Purpose: Verify the UC-21 friends list exposes current friendships, presence, and empty inbox state end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getFriendsSummary } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('registered users can load friends with online and offline presence plus an empty request inbox', async () => {
  const harness = await createFriendsHarness();

  try {
    const response = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);
    const friendById = new Map(response.body.friends.map((friend) => [friend.userId, friend]));

    assert.equal(response.status, 200);
    assert.equal(friendById.get(harness.onlineFriend.accountId).isOnline, true);
    assert.equal(friendById.get(harness.offlineFriend.accountId).isOnline, false);
    assert.deepEqual(response.body.incomingRequests, []);
    assert.deepEqual(response.body.outgoingRequests, []);
  } finally {
    await harness.close();
  }
});

