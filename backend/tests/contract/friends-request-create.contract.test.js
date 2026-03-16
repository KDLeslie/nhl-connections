/* Purpose: Verify the UC-21 friend-request create endpoint exposes the documented payload and idempotency shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postFriendRequest } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend request create returns the documented request payload and replays idempotent retries', async () => {
  const harness = await createFriendsHarness();

  try {
    const firstResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      {
        ...harness.requesterHeaders,
        'idempotency-key': 'friends-contract-create'
      }
    );
    const replayedResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      {
        ...harness.requesterHeaders,
        'idempotency-key': 'friends-contract-create'
      }
    );

    assert.equal(firstResponse.status, 201);
    assert.equal(replayedResponse.status, 201);
    assert.equal(typeof firstResponse.body.requestId, 'string');
    assert.equal(firstResponse.body.requesterUserId, harness.requester.accountId);
    assert.equal(firstResponse.body.recipientUserId, harness.recipient.accountId);
    assert.equal(firstResponse.body.status, 'pending');
    assert.equal(typeof firstResponse.body.expiresAt, 'string');
    assert.equal(replayedResponse.body.requestId, firstResponse.body.requestId);
  } finally {
    await harness.close();
  }
});

