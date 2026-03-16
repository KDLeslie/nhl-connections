/* Purpose: Verify the UC-21 accept and decline endpoints expose the documented friendship and request payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postAcceptFriendRequest,
  postDeclineFriendRequest,
  postFriendRequest
} from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend request accept returns the documented friendship payload shape', async () => {
  const harness = await createFriendsHarness();

  try {
    const createResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );
    const acceptResponse = await postAcceptFriendRequest(
      harness.server.baseUrl,
      createResponse.body.requestId,
      harness.recipientHeaders
    );

    assert.equal(acceptResponse.status, 200);
    assert.equal(typeof acceptResponse.body.friendshipId, 'string');
    assert.equal(typeof acceptResponse.body.createdAt, 'string');
    assert.deepEqual(
      [acceptResponse.body.userIdA, acceptResponse.body.userIdB].sort(),
      [harness.requester.accountId, harness.recipient.accountId].sort()
    );
  } finally {
    await harness.close();
  }
});

test('friend request decline returns the documented request payload shape', async () => {
  const harness = await createFriendsHarness();

  try {
    const pendingRequest = harness.seedFriendRequest({
      recipientUserId: harness.recipient.accountId,
      requesterUserId: harness.searchCandidate.accountId
    });
    const declineResponse = await postDeclineFriendRequest(
      harness.server.baseUrl,
      pendingRequest.requestId,
      harness.recipientHeaders
    );

    assert.equal(declineResponse.status, 200);
    assert.equal(declineResponse.body.requestId, pendingRequest.requestId);
    assert.equal(declineResponse.body.requesterUserId, harness.searchCandidate.accountId);
    assert.equal(declineResponse.body.recipientUserId, harness.recipient.accountId);
    assert.equal(declineResponse.body.status, 'declined');
    assert.equal(typeof declineResponse.body.updatedAt, 'string');
  } finally {
    await harness.close();
  }
});

