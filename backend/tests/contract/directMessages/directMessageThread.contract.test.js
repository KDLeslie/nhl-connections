/* Purpose: Verify the UC-24 thread retrieval and local-hide HTTP contract shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deleteDirectMessageThread,
  getDirectMessageThread
} from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message thread contract loads an eligible friend thread and supports local hide plus reopen', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const initialThread = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    assert.equal(initialThread.status, 200);
    assert.equal(initialThread.body.friendId, harness.onlineFriend.accountId);
    assert.equal(Array.isArray(initialThread.body.messages), true);
    assert.equal(initialThread.body.messages.length, 0);
    assert.equal(typeof initialThread.body.threadId, 'string');

    const hideResponse = await deleteDirectMessageThread(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    assert.equal(hideResponse.status, 204);
    assert.equal(
      harness.context.models.directMessageRepository.getThreadVisibility({
        playerId: harness.requester.accountId,
        threadId: initialThread.body.threadId
      }).isHiddenLocally,
      true
    );

    const reopenedThread = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    assert.equal(reopenedThread.status, 200);
    assert.equal(reopenedThread.body.threadId, initialThread.body.threadId);
    assert.equal(
      harness.context.models.directMessageRepository.getThreadVisibility({
        playerId: harness.requester.accountId,
        threadId: initialThread.body.threadId
      }).isHiddenLocally,
      false
    );
  } finally {
    await harness.close();
  }
});

test('direct-message thread contract rejects unauthenticated and non-friend thread access', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const unauthenticatedThread = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.onlineFriend.accountId
    );
    assert.equal(unauthenticatedThread.status, 401);
    assert.equal(unauthenticatedThread.body.errorCode, 'DIRECT_MESSAGE_UNAUTHENTICATED');

    const forbiddenThread = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.nonFriend.accountId,
      harness.requesterHeaders
    );
    assert.equal(forbiddenThread.status, 403);
    assert.equal(forbiddenThread.body.errorCode, 'DIRECT_MESSAGE_FORBIDDEN');
  } finally {
    await harness.close();
  }
});

