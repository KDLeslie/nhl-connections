/* Purpose: Verify UC-23 late-join history loading stays within retention and latency expectations. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getLobbyChatHistory, postLobbyChatMessage } from '../helpers/http.js';
import { createLobbyChatHarness } from '../setup/chatTestHarness.js';

test('late-join history reads return the most recent 50 messages within 2 seconds', async () => {
  const harness = await createLobbyChatHarness();

  try {
    const lobby = harness.createLobby();
    harness.joinAsGuest(lobby.lobbyId);

    for (let index = 1; index <= 55; index += 1) {
      const response = await postLobbyChatMessage(
        harness.server.baseUrl,
        lobby.lobbyId,
        {
          clientMessageId: `history-${index}`,
          content: `message ${index}`
        },
        harness.hostHeaders
      );
      assert.equal(response.status, 201);
      if (index % 5 === 0) {
        harness.clock.advanceByMilliseconds(10_001);
      }
    }

    const beforeRead = Date.now();
    const historyResponse = await getLobbyChatHistory(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.guestHeaders
    );
    const durationMilliseconds = Date.now() - beforeRead;

    assert.equal(historyResponse.status, 200);
    assert.equal(historyResponse.body.messages.length, 50);
    assert.equal(historyResponse.body.messages[0].clientMessageId, 'history-6');
    assert.equal(historyResponse.body.messages[49].clientMessageId, 'history-55');
    assert.equal(durationMilliseconds < 2000, true);
  } finally {
    await harness.close();
  }
});
