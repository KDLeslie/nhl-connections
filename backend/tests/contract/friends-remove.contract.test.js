/* Purpose: Verify the UC-21 remove-friend endpoint exposes the documented removal payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteFriend } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend removal returns the documented removal payload shape', async () => {
  const harness = await createFriendsHarness();

  try {
    const response = await deleteFriend(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      removed: true
    });
  } finally {
    await harness.close();
  }
});

