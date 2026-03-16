/* Purpose: Verify UC-24 thread load, send, and offline-presentation timing stay within documented thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getDirectMessageThread,
  postDirectMessage
} from '../../helpers/http.js';
import { createDirectMessagesHarness } from '../../helpers/direct-messages-harness.js';

test('direct-message timing samples stay within SC-001, SC-002, and SC-003 thresholds', async () => {
  const harness = await createDirectMessagesHarness();

  try {
    const threadLoadStartedAt = Date.now();
    const threadResponse = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      harness.requesterHeaders
    );
    const threadLoadMilliseconds = Date.now() - threadLoadStartedAt;
    assert.equal(threadResponse.status, 200);
    assert.equal(threadLoadMilliseconds < 2000, true);

    const sendStartedAt = Date.now();
    const sendResponse = await postDirectMessage(
      harness.server.baseUrl,
      harness.onlineFriend.accountId,
      {
        clientMessageId: 'perf-1',
        content: 'fast send'
      },
      harness.requesterHeaders
    );
    const sendMilliseconds = Date.now() - sendStartedAt;
    assert.equal(sendResponse.status, 201);
    assert.equal(sendMilliseconds < 1000, true);

    const offlineSend = await postDirectMessage(
      harness.server.baseUrl,
      harness.offlineFriend.accountId,
      {
        clientMessageId: 'perf-offline-1',
        content: 'offline follow-up'
      },
      harness.requesterHeaders
    );
    assert.equal(offlineSend.status, 201);

    const offlineSession = harness.connectOfflineFriend();
    const reconnectStartedAt = Date.now();
    const reconnectHistory = await getDirectMessageThread(
      harness.server.baseUrl,
      harness.requester.accountId,
      {
        'x-session-id': offlineSession.sessionId
      }
    );
    const reconnectMilliseconds = Date.now() - reconnectStartedAt;
    assert.equal(reconnectHistory.status, 200);
    assert.equal(reconnectMilliseconds < 2000, true);
  } finally {
    await harness.close();
  }
});

