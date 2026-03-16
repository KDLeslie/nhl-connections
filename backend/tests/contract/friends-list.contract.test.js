/* Purpose: Verify the UC-21 friends list endpoint exposes the documented summary shape and RBAC behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getFriendsSummary } from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';
import { seedRegisteredAccount, seedSession } from '../helpers/auth-fixtures.js';

test('friends list returns the documented summary payload shape', async () => {
  const harness = await createFriendsHarness();

  try {
    const response = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(response.body.friends), true);
    assert.equal(Array.isArray(response.body.incomingRequests), true);
    assert.equal(Array.isArray(response.body.outgoingRequests), true);
    assert.equal(response.body.friends.length >= 2, true);
    const firstFriend = response.body.friends[0];
    assert.equal(typeof firstFriend.userId, 'string');
    assert.equal(typeof firstFriend.username, 'string');
    assert.equal(typeof firstFriend.isOnline, 'boolean');
    assert.equal('email' in firstFriend, false);
    assert.equal('passwordHash' in firstFriend, false);
  } finally {
    await harness.close();
  }
});

test('friends list rejects non-registered sessions', async () => {
  const harness = await createFriendsHarness();

  try {
    const guestAccount = await seedRegisteredAccount(harness.context, {
      createProfile: false,
      role: 'guest_user',
      suffix: 'friends-contract-guest'
    });
    const guestSession = seedSession(harness.context, {
      accountId: guestAccount.accountId,
      role: 'guest_user',
      sessionId: 'session-friends-contract-guest'
    });
    const response = await getFriendsSummary(harness.server.baseUrl, {
      'x-session-id': guestSession.sessionId
    });

    assert.equal(response.status, 403);
    assert.equal(response.body.errorCode, 'SESSION_ROLE_FORBIDDEN');
    assert.match(response.body.message, /registered players can manage friends/i);
  } finally {
    await harness.close();
  }
});

