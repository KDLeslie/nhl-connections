/* Purpose: Verify UC-21 request validation rejects user-not-found, already-friends, and self-add attempts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postFriendRequest } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friends request validation surfaces user-not-found, already-friends, and self-add errors', async () => {
  const harness = await createFriendsHarness();

  try {
    const missingUserResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: 'missing-user'
      },
      harness.requesterHeaders
    );
    const alreadyFriendsResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.onlineFriend.username
      },
      harness.requesterHeaders
    );
    const selfAddResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.requester.username
      },
      harness.requesterHeaders
    );

    assert.equal(missingUserResponse.status, 404);
    assert.equal(missingUserResponse.body.errorCode, 'USER_NOT_FOUND');
    assert.equal(alreadyFriendsResponse.status, 409);
    assert.equal(alreadyFriendsResponse.body.errorCode, 'ALREADY_FRIENDS');
    assert.equal(selfAddResponse.status, 409);
    assert.equal(selfAddResponse.body.errorCode, 'SELF_ADD_NOT_ALLOWED');
  } finally {
    await harness.close();
  }
});

