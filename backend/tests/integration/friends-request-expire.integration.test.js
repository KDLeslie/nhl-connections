/* Purpose: Verify UC-21 decline and expiry flows avoid friendships, notify the requester, and allow resend after expiry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getFriendsSummary,
  postDeclineFriendRequest,
  postFriendRequest
} from '../helpers/http.js';
import { createFriendsHarness } from '../helpers/friends-harness.js';

test('declined and expired requests do not create friendships and expired pairs can resend', async () => {
  const harness = await createFriendsHarness();

  try {
    const decliningRequest = harness.seedFriendRequest({
      recipientUserId: harness.recipient.accountId,
      requesterUserId: harness.requester.accountId
    });
    const declineResponse = await postDeclineFriendRequest(
      harness.server.baseUrl,
      decliningRequest.requestId,
      harness.recipientHeaders
    );

    assert.equal(declineResponse.status, 200);
    assert.deepEqual(harness.listNotifications(harness.requester.accountId)[0], {
      declinedAt: declineResponse.body.updatedAt,
      recipientUserId: harness.recipient.accountId,
      recipientUsername: harness.recipient.username,
      requestId: declineResponse.body.requestId,
      type: 'friend_request.declined'
    });

    harness.seedFriendRequest({
      createdAt: '2026-03-08T19:00:00.000Z',
      expiresAt: '2026-03-08T20:00:00.000Z',
      recipientUserId: harness.recipient.accountId,
      requesterUserId: harness.requester.accountId
    });
    const summaryAfterExpiry = await getFriendsSummary(harness.server.baseUrl, harness.requesterHeaders);
    const resendResponse = await postFriendRequest(
      harness.server.baseUrl,
      {
        username: harness.recipient.username
      },
      harness.requesterHeaders
    );

    assert.equal(summaryAfterExpiry.body.outgoingRequests.length, 0);
    assert.equal(
      summaryAfterExpiry.body.friends.some((friend) => friend.userId === harness.recipient.accountId),
      false
    );
    assert.equal(resendResponse.status, 201);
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

