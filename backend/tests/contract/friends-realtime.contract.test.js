/* Purpose: Verify UC-21 request, acceptance, decline, expiry, and list update events publish to deterministic user streams. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getFriendsSummary,
  postAcceptFriendRequest,
  postDeclineFriendRequest,
  postFriendRequest
} from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('friends realtime events publish for create, accept, decline, and expiry transitions', async () => {
  const harness = await createFriendsHarness();

  try {
    const createResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );
    const requesterCreateEvents = harness.listPublishedEvents(harness.requester.accountId);
    const recipientCreateEvents = harness.listPublishedEvents(harness.recipient.accountId);

    assert.equal(requesterCreateEvents.some((event) => event.eventType === 'friends.request.sent'), true);
    assert.equal(recipientCreateEvents.some((event) => event.eventType === 'friends.request.sent'), true);

    const acceptResponse = await postAcceptFriendRequest(
      harness.server.baseUrl,
      createResponse.body.requestId,
      harness.recipientHeaders
    );

    assert.equal(acceptResponse.status, 200);
    const requesterAcceptEvents = harness.listPublishedEvents(harness.requester.accountId);
    const recipientAcceptEvents = harness.listPublishedEvents(harness.recipient.accountId);
    assert.equal(requesterAcceptEvents.some((event) => event.eventType === 'friends.request.accepted'), true);
    assert.equal(requesterAcceptEvents.some((event) => event.eventType === 'friends.list.updated'), true);
    assert.equal(recipientAcceptEvents.some((event) => event.eventType === 'friends.list.updated'), true);

    const declinedRequest = harness.seedFriendRequest({
      recipientUserId: harness.recipient.accountId,
      requesterUserId: harness.searchCandidate.accountId
    });
    await postDeclineFriendRequest(
      harness.server.baseUrl,
      declinedRequest.requestId,
      harness.recipientHeaders
    );
    assert.equal(
      harness.listPublishedEvents(harness.searchCandidate.accountId).some(
        (event) => event.eventType === 'friends.request.declined'
      ),
      true
    );

    harness.seedFriendRequest({
      createdAt: '2026-03-08T19:00:00.000Z',
      expiresAt: '2026-03-08T20:00:00.000Z',
      recipientUserId: harness.recipient.accountId,
      requesterUserId: harness.requester.accountId
    });
    await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);
    assert.equal(
      harness.listPublishedEvents(harness.requester.accountId).some(
        (event) => event.eventType === 'friends.request.expired'
      ),
      true
    );
  } finally {
    await harness.close();
  }
});

