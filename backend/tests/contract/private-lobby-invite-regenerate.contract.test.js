/* Purpose: Verify invite regeneration returns the documented invalidation payload for UC-17. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyCreate,
  postPrivateLobbyInviteRegenerate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('invite regeneration returns the documented replacement invite payload', async () => {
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
    const response = await postPrivateLobbyInviteRegenerate(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.lobbyId, createResponse.body.lobbyId);
    assert.equal(response.body.invalidatedPrevious, true);
    assert.match(response.body.inviteCode, /^[A-Z0-9]{8,}$/);
    assert.notEqual(response.body.inviteCode, createResponse.body.inviteCode);
    assert.match(response.body.inviteLink, /\/join\/[A-Z0-9]+$/);
  } finally {
    await harness.close();
  }
});
