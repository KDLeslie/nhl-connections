/* Purpose: Verify UC-17 preserves lobby state across a failed realtime connect and successful retry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('host can retry lobby connection without losing the original lobby after a realtime failure', async () => {
  const harness = await createPrivateLobbyHarness({
    testControls: {
      initialLobbyConnectFailuresRemaining: 1
    }
  });

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const failedConnect = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    const retryConnect = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    const lobby = harness.context.lobby.services.lobbyRepository.getLobby(createResponse.body.lobbyId);
    const attempts = harness.context.lobby.services.lobbyConnectionService.listAttempts(
      createResponse.body.lobbyId
    );

    assert.equal(failedConnect.status, 503);
    assert.equal(failedConnect.body.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(failedConnect.body.retryable, true);
    assert.equal(retryConnect.status, 200);
    assert.equal(retryConnect.body.lobbyId, createResponse.body.lobbyId);
    assert.equal(lobby.status, 'active');
    assert.equal(attempts.length, 2);
    assert.equal(harness.context.lobby.services.lobbyRepository.countLobbies(), 1);
  } finally {
    await harness.close();
  }
});
