/* Purpose: Verify the UC-24 send HTTP contract for accepted, invalid, duplicate, and rate-limited sends. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postDirectMessage } from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message send contract returns the accepted message, duplicate metadata, and rate-limit headers', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const acceptedResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'dm-1',
        content: 'hello direct messages'
      },
      harness.requesterHeaders
    );
    assert.equal(acceptedResponse.status, 201);
    assert.equal(acceptedResponse.body.threadId, harness.threadFor(harness.onlineFriend.accountId).threadId);
    assert.equal(acceptedResponse.body.senderId, harness.requester.accountId);
    assert.equal(acceptedResponse.body.recipientId, harness.onlineFriend.accountId);
    assert.equal(acceptedResponse.body.deliveryState, 'delivered_online');

    const duplicateResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'dm-1',
        content: 'hello direct messages'
      },
      harness.requesterHeaders
    );
    assert.equal(duplicateResponse.status, 409);
    assert.deepEqual(duplicateResponse.body, {
      clientMessageId: 'dm-1',
      dedupeWindowSeconds: 600,
      errorCode: 'DUPLICATE_MESSAGE',
      existingMessageId: acceptedResponse.body.messageId,
      message: 'Duplicate message suppressed.',
      threadId: acceptedResponse.body.threadId
    });

    for (let index = 2; index <= 20; index += 1) {
      const response = await postDirectMessage(
        harness.server.baseUrl,
        harness.onlineFriend.accountId,
        {
          clientMessageId: `dm-${index}`,
          content: `message ${index}`
        },
        harness.requesterHeaders
      );
      assert.equal(response.status, 201);
    }

    const rateLimitedResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'dm-21',
        content: 'message 21'
      },
      harness.requesterHeaders
    );
    assert.equal(rateLimitedResponse.status, 429);
    assert.equal(rateLimitedResponse.headers['retry-after'], '60');
    assert.deepEqual(rateLimitedResponse.body, {
      errorCode: 'RATE_LIMITED',
      limitWindowSeconds: 60,
      maxAcceptedMessages: 20,
      message: 'You have reached the direct-message send limit. Please try again shortly.',
      retryAfterSeconds: 60,
      retryable: true
    });
  } finally {
    await harness.close();
  }
});

test('direct-message send contract returns validation failures without storing a message', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const emptyMessage = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'invalid-1',
        content: '   '
      },
      harness.requesterHeaders
    );
    assert.equal(emptyMessage.status, 400);
    assert.equal(emptyMessage.body.errorCode, 'DIRECT_MESSAGE_MESSAGE_EMPTY');

    const unsupportedMessage = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'invalid-2',
        content: 'hello\u0007world'
      },
      harness.requesterHeaders
    );
    assert.equal(unsupportedMessage.status, 400);
    assert.equal(unsupportedMessage.body.errorCode, 'DIRECT_MESSAGE_MESSAGE_UNSUPPORTED_CHARACTERS');

    assert.equal(harness.threadFor(harness.onlineFriend.accountId), null);
  } finally {
    await harness.close();
  }
});
