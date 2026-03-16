/* Purpose: Verify host stop-hosting returns the documented empty-body success contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { deletePrivateLobby, postPrivateLobbyCreate } from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby close returns 204 with an empty body', async () => {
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

    const response = await deletePrivateLobby(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    assert.equal(response.status, 204);
    assert.deepEqual(response.body, {});
  } finally {
    await harness.close();
  }
});
