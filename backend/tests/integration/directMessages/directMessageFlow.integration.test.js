/* Purpose: Verify UC-24 online/offline delivery, storage rollback, and history-unavailable behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getJson,
  getDirectMessageThread,
  postDirectMessage
} from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message inbox only returns pending offline messages', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const onlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'inbox-online-1',
        content: 'online ping'
      },
      harness.requesterHeaders
    );
    assert.equal(onlineSend.status, 201);
    assert.equal(onlineSend.body.deliveryState, 'delivered_online');

    const onlineInbox = await getJson(
      harness.server.baseUrl,
      '/api/direct-messages/inbox',
      harness.onlineFriendHeaders
    );
    assert.equal(onlineInbox.status, 200);
    assert.deepEqual(onlineInbox.body.items, []);

    const offlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.offlineFriend.accountId,
      {
        clientMessageId: 'inbox-offline-1',
        content: 'offline ping'
      },
      harness.requesterHeaders
    );
    assert.equal(offlineSend.status, 201);
    assert.equal(offlineSend.body.deliveryState, 'pending_offline_delivery');

    const offlineSession = harness.connectOfflineFriend('session-dm-offline-friend-inbox');
    const offlineInbox = await getJson(
      harness.server.baseUrl,
      '/api/direct-messages/inbox',
      {
        'x-session-id': offlineSession.sessionId
      }
    );

    assert.equal(offlineInbox.status, 200);
    assert.equal(offlineInbox.body.items.length, 1);
    assert.equal(offlineInbox.body.items[0].message.deliveryState, 'pending_offline_delivery');
  } finally {
    await harness.close();
  }
});

test('direct-message flow treats stale active sessions as offline for delivery state', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    harness.clock.advanceByMilliseconds(6 * 60 * 1000);

    const sendToStaleSession = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'stale-session-offline-1',
        content: 'stale recipient session should be offline'
      },
      harness.requesterHeaders
    );

    assert.equal(sendToStaleSession.status, 201);
    assert.equal(sendToStaleSession.body.deliveryState, 'pending_offline_delivery');
  } finally {
    await harness.close();
  }
});

test('direct-message flow stores online sends and presents offline messages after reconnect', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const onlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'flow-online-1',
        content: 'hello online'
      },
      harness.requesterHeaders
    );
    assert.equal(onlineSend.status, 201);
    assert.equal(onlineSend.body.deliveryState, 'delivered_online');

    const offlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.offlineFriend.accountId,
      {
        clientMessageId: 'flow-offline-1',
        content: 'hello offline'
      },
      harness.requesterHeaders
    );
    assert.equal(offlineSend.status, 201);
    assert.equal(offlineSend.body.deliveryState, 'pending_offline_delivery');

    const offlineSession = harness.connectOfflineFriend();
    const offlineHistory = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.requester.accountId,
      {
        'x-session-id': offlineSession.sessionId
      }
    );
    assert.equal(offlineHistory.status, 200);
    assert.deepEqual(
      offlineHistory.body.messages.map((message) => message.deliveryState),
      ['presented_after_reconnect']
    );
  } finally {
    await harness.close();
  }
});

test('direct-message flow keeps write-path sends available during history outages and rolls back storage failures safely', async () => {
  const historyHarness = await createDirectMessagesHarness({
    testControls: {
      directMessageHistoryFailuresRemaining: 1
    }
  });

  try {
    const unavailableHistory = await getDirectMessageThread(
      historyHarness.server.baseUrl,
      historyHarness.onlineFriend.accountId,
      historyHarness.requesterHeaders
    );
    assert.equal(unavailableHistory.status, 503);
    assert.equal(unavailableHistory.body.errorCode, 'DIRECT_MESSAGE_HISTORY_UNAVAILABLE');

    const sendWhileHistoryDown = await postDirectMessage(
      historyHarness.server.baseUrl,
      historyHarness.onlineFriend.accountId,
      {
        clientMessageId: 'history-down-1',
        content: 'send still allowed'
      },
      historyHarness.requesterHeaders
    );
    assert.equal(sendWhileHistoryDown.status, 201);
  } finally {
    await historyHarness.close();
  }

  const storageHarness = await createDirectMessagesHarness({
    testControls: {
      directMessageStorageFailuresRemaining: 1
    }
  });

  try {
    const failedSend = await postDirectMessage(
      storageHarness.server.baseUrl,
      storageHarness.onlineFriend.accountId,
      {
        clientMessageId: 'storage-fail-1',
        content: 'message should roll back'
      },
      storageHarness.requesterHeaders
    );
    assert.equal(failedSend.status, 503);
    assert.equal(failedSend.body.errorCode, 'DIRECT_MESSAGE_STORAGE_UNAVAILABLE');

    const thread = storageHarness.threadFor(storageHarness.onlineFriend.accountId);
    assert.equal(thread, null);
    assert.deepEqual(storageHarness.context.models.sendIdempotencyRepository.listRecords(), []);
  } finally {
    await storageHarness.close();
  }
});

