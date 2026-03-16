/* Purpose: Verify the UC-24 moderation-audit contract for blocked sends and admin retrieval. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDirectMessageModerationEvent,
  postDirectMessage
} from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message moderation contract exposes blocked-send audit metadata to admins only', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const blockedSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'blocked-1',
        content: 'this blocked message should be rejected'
      },
      harness.requesterHeaders
    );
    assert.equal(blockedSend.status, 403);
    assert.equal(blockedSend.body.errorCode, 'DIRECT_MESSAGE_MODERATION_BLOCKED');
    assert.equal(typeof blockedSend.body.moderationEventId, 'string');

    const adminRead = await getDirectMessageModerationEvent(
      harness.server.baseUrl,
      blockedSend.body.moderationEventId,
      harness.adminHeaders
    );
    assert.equal(adminRead.status, 200);
    assert.equal(adminRead.body.senderId, harness.requester.accountId);
    assert.equal(adminRead.body.recipientId, harness.onlineFriend.accountId);
    assert.equal(adminRead.body.reasonCode, 'blocked_term');
    assert.equal(adminRead.body.reviewStatus, 'pending_review');
    assert.equal(typeof adminRead.body.contentFingerprint, 'string');

    const nonAdminRead = await getDirectMessageModerationEvent(
      harness.server.baseUrl,
      blockedSend.body.moderationEventId,
      harness.requesterHeaders
    );
    assert.equal(nonAdminRead.status, 403);
    assert.equal(nonAdminRead.body.errorCode, 'DIRECT_MESSAGE_MODERATION_FORBIDDEN');
  } finally {
    await harness.close();
  }
});

