/* Purpose: Verify UC-17 expires a disconnected host lobby after the grace window elapses without reconnection. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('host disconnect grace windows expire the lobby when reconnection does not happen in time', async () => {
  const harness = await createPrivateLobbyHarness();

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

    await postPrivateLobbyConnect(harness.server.baseUrl, createResponse.body.lobbyId, harness.hostHeaders);
    harness.context.lobby.services.lobbyConnectionService.markHostDisconnected({
      lobbyId: createResponse.body.lobbyId
    });
    harness.clock.advanceByMilliseconds((10 * 60 * 1000) + 1000);

    const reconnectResponse = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    const lobby = harness.context.lobby.services.lobbyRepository.getLobby(createResponse.body.lobbyId);

    assert.equal(reconnectResponse.status, 409);
    assert.equal(reconnectResponse.body.errorCode, 'LOBBY_EXPIRED');
    assert.equal(lobby.status, 'expired');
  } finally {
    await harness.close();
  }
});
