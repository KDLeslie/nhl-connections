/* Purpose: Verify the UC-21 user-search endpoint exposes the documented result payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { searchFriends } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friend search returns the documented result payload shape', async () => {
  const harness = await createFriendsHarness();

  try {
    const response = await searchFriends(
      harness.server.baseUrl,
      'search_candidate',
      harness.requesterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(response.body.results), true);
    assert.equal(response.body.results.length >= 1, true);
    assert.equal(response.body.results.some((result) => result.userId === harness.requester.accountId), false);
    assert.equal(typeof response.body.results[0].userId, 'string');
    assert.equal(typeof response.body.results[0].username, 'string');
  } finally {
    await harness.close();
  }
});

