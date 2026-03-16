/* Purpose: Verify private-lobby state polling returns the documented roster snapshot for hosts. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrivateLobbyState,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby state returns the latest roster snapshot for the host participant', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4,
          turnTimerSeconds: 45
        }
      },
      harness.hostHeaders
    );

    await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    const response = await getPrivateLobbyState(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      createResponse.body.hostParticipantId,
      harness.hostHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.lobbyId, createResponse.body.lobbyId);
    assert.equal(response.body.hostParticipantId, createResponse.body.hostParticipantId);
    assert.equal(response.body.visibility, 'private');
    assert.equal(response.body.participants.length, 1);
    assert.equal(response.body.participants[0].role, 'host');
  } finally {
    await harness.close();
  }
});
