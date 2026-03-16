/* Purpose: Verify UC-21 request retries remain idempotent and duplicate pending requests are rejected. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postFriendRequest } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend request retries replay with the same key and reject duplicate pending requests otherwise', async () => {
  const harness = await createFriendsHarness();

  try {
    const firstResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      {
        ...harness.requesterHeaders,
        'idempotency-key': 'friends-duplicate-key'
      }
    );
    const replayedResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      {
        ...harness.requesterHeaders,
        'idempotency-key': 'friends-duplicate-key'
      }
    );
    const duplicateResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );

    assert.equal(firstResponse.status, 201);
    assert.equal(replayedResponse.status, 201);
    assert.equal(replayedResponse.body.requestId, firstResponse.body.requestId);
    assert.equal(duplicateResponse.status, 409);
    assert.equal(duplicateResponse.body.errorCode, 'DUPLICATE_REQUEST');
  } finally {
    await harness.close();
  }
});

