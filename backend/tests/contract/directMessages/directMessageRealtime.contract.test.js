/* Purpose: Verify the UC-24 realtime direct-message channel emits accepted, pending, and hidden events without duplicate replays. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postDirectMessage } from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message realtime contract emits online delivery, pending-delivery, hidden-thread, and dedupe-safe payloads', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const initialThread = await harness.context.services.directMessageService.getThread({
      friendId: harness.onlineFriend.accountId,
      requesterId: harness.requester.accountId
    });
    const recipientEvents = [];
    const requesterEvents = [];

    const unsubscribeRecipient = harness.context.directMessages.realtime.directMessageChannel.subscribe({
      threadId: initialThread.threadId,
      userId: harness.onlineFriend.accountId
    }, (event) => {
      recipientEvents.push(event);
    });
    const unsubscribeRequester = harness.context.directMessages.realtime.directMessageChannel.subscribe({
      threadId: initialThread.threadId,
      userId: harness.requester.accountId
    }, (event) => {
      requesterEvents.push(event);
    });

    const acceptedResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'rt-1',
        content: 'hello online friend'
      },
      harness.requesterHeaders
    );
    assert.equal(acceptedResponse.status, 201);

    const duplicateResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'rt-1',
        content: 'hello online friend'
      },
      harness.requesterHeaders
    );
    assert.equal(duplicateResponse.status, 409);

    await harness.context.services.directMessageService.hideThread({
      friendId: harness.onlineFriend.accountId,
      requesterId: harness.requester.accountId
    });

    unsubscribeRecipient();
    unsubscribeRequester();

    assert.deepEqual(
      requesterEvents.map((event) => event.eventType),
      ['dm.message.received', 'dm.thread.hidden']
    );
    assert.deepEqual(
      recipientEvents.map((event) => event.eventType),
      ['dm.message.received']
    );

    const offlineThread = harness.context.services.directMessageService.getThread({
      friendId: harness.offlineFriend.accountId,
      requesterId: harness.requester.accountId
    });
    const offlineRequesterEvents = [];
    const unsubscribeOfflineRequester = harness.context.directMessages.realtime.directMessageChannel.subscribe({
      threadId: offlineThread.threadId,
      userId: harness.requester.accountId
    }, (event) => {
      offlineRequesterEvents.push(event);
    });

    const offlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.offlineFriend.accountId,
      {
        clientMessageId: 'rt-offline-1',
        content: 'offline delivery'
      },
      harness.requesterHeaders
    );
    assert.equal(offlineSend.status, 201);
    unsubscribeOfflineRequester();

    assert.deepEqual(
      offlineRequesterEvents.map((event) => event.eventType),
      ['dm.message.received', 'dm.delivery.pending']
    );
  } finally {
    await harness.close();
  }
});

