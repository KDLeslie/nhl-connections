/* Purpose: Ensure private-lobby host polling and friend-list reads do not trip the shared mutation rate limit. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePrivateLobby,
  getLobbyInviteFriends,
  getPrivateLobbyState,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby state polling and invite-friend reads remain available after host creation and connect', async () => {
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

    const connectResponse = await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    assert.equal(connectResponse.status, 200);

    for (let requestCount = 0; requestCount < 6; requestCount += 1) {
      const stateResponse = await getPrivateLobbyState(
        harness.server.baseUrl,
        createResponse.body.lobbyId,
        createResponse.body.hostParticipantId,
        harness.hostHeaders
      );

      assert.equal(stateResponse.status, 200);
      assert.equal(stateResponse.body.lobbyId, createResponse.body.lobbyId);
    }

    for (let requestCount = 0; requestCount < 6; requestCount += 1) {
      const friendsResponse = await getLobbyInviteFriends(
        harness.server.baseUrl,
        createResponse.body.lobbyId,
        harness.hostHeaders
      );

      assert.equal(friendsResponse.status, 200);
      assert.deepEqual(friendsResponse.body.friends, []);
    }

    const closeResponse = await deletePrivateLobby(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    assert.equal(closeResponse.status, 204);
  } finally {
    await harness.close();
  }
});
