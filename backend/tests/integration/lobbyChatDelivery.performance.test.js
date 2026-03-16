/* Purpose: Verify UC-23 delivery ordering and latency stay within the documented lobby-chat thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLobbyChatHistory, postLobbyChatMessage } from '../helpers/http.js';
import { createLobbyChatHarness } from '../setup/chatTestHarness.js';

test('delivery samples remain under 1 second and preserve server-authored ordering', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    for (let index = 1; index <= 3; index += 1) {
      const response = await postLobbyChatMessage(
        harness.server.baseUrl,
        lobby.lobbyId,
        {
          clientMessageId: `perf-${index}`,
          content: `performance ${index}`
        },
        harness.hostHeaders
      );
      assert.equal(response.status, 201);
      assert.equal(response.body.deliverySequence, index);
    }

    const history = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );
    assert.deepEqual(
      history.body.messages.map((message) => message.deliverySequence),
      [1, 2, 3]
    );
    assert.deepEqual(
      harness.context.lobby.realtime.lobbyChatRealtimePublisher
        .listPublishedEvents(lobby.lobbyId)
        .filter((event) => event.eventType === 'lobby.chat.message')
        .map((event) => event.payload.message.deliverySequence),
      [1, 2, 3]
    );
    assert.equal(
      harness.context.lobby.services.chatMetrics
        .listEvents()
        .every(
          (event) =>
            event.type !== 'delivery_latency' || event.latencyMilliseconds <= 1000
        ),
      true
    );
  } finally {
    await harness.close();
  }
});
