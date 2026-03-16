/* Purpose: Verify UC-21 friend requests notify recipients, accept cleanly, and synchronize both friends lists. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getFriendsSummary,
  postAcceptFriendRequest,
  postFriendRequest
} from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('sending and accepting a friend request adds both users to each others lists', async () => {
  const harness = await createFriendsHarness();

  try {
    const createResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );

    assert.equal(createResponse.status, 201);
    assert.deepEqual(harness.listNotifications(harness.recipient.accountId)[0], {
      expiresAt: createResponse.body.expiresAt,
      requestId: createResponse.body.requestId,
      requesterUserId: harness.requester.accountId,
      requesterUsername: harness.requester.username,
      type: 'friend_request.received'
    });

    const acceptResponse = await postAcceptFriendRequest(
      harness.server.baseUrl,
      createResponse.body.requestId,
      harness.recipientHeaders
    );
    const requesterSummary = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);
    const recipientSummary = await getFriendsSummary(harness.server.baseUrl, harness.recipientHeaders);

    assert.equal(acceptResponse.status, 200);
    assert.equal(
      requesterSummary.body.friends.some((friend) => friend.userId === harness.recipient.accountId),
      true
    );
    assert.equal(
      recipientSummary.body.friends.some((friend) => friend.userId === harness.requester.accountId),
      true
    );
    assert.equal(requesterSummary.body.outgoingRequests.length, 0);
    assert.equal(recipientSummary.body.incomingRequests.length, 0);
  } finally {
    await harness.close();
  }
});

