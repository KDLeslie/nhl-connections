/* Purpose: Verify UC-21 friend removal synchronizes both lists and rejects repeat removals. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteFriend, getFriendsSummary } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('removing a friend updates both lists and repeat removals return not-friends', async () => {
  const harness = await createFriendsHarness();

  try {
    const firstResponse = await deleteFriend(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    const secondResponse = await deleteFriend(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    const summaryResponse = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);

    assert.equal(firstResponse.status, 200);
    assert.equal(secondResponse.status, 404);
    assert.equal(secondResponse.body.errorCode, 'NOT_FRIENDS');
    assert.equal(
      summaryResponse.body.friends.some((friend) => friend.userId === harness.onlineFriend.accountId),
      false
    );
    assert.equal(
      harness.listPublishedEvents(harness.requester.accountId).some(
        (event) => event.eventType === 'friends.list.updated'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});

