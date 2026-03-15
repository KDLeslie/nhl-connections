/* Purpose: Verify private-lobby connect responses expose the documented reconnect-safe payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby connect returns the documented active-lobby payload', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 3
        }
      },
      harness.hostHeaders
    );
    const response = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.lobbyId, createResponse.body.lobbyId);
    assert.equal(response.body.status, 'active');
    assert.equal(response.body.hostParticipantId, createResponse.body.hostParticipantId);
    assert.equal(response.body.recoverable, true);
    assert.equal(typeof response.body.connectedAt, 'string');
  } finally {
    await harness.close();
  }
});
