/* Purpose: Verify UC-21 service failures surface a retryable unavailable response without partial data. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getFriendsSummary } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friends service failures return a retryable unavailable response', async () => {
  const harness = await createFriendsHarness({
    testControls: {
      friendsServiceFailuresRemaining: 1
    }
  });

  try {
    const response = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);

    assert.equal(response.status, 503);
    assert.equal(response.body.errorCode, 'FRIENDS_SERVICE_UNAVAILABLE');
    assert.equal(response.body.retryable, true);
    assert.equal('friends' in response.body, false);
  } finally {
    await harness.close();
  }
});

