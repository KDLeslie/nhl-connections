/* Purpose: Verify UC-17 invite regeneration invalidates the previous invite credential before match start. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyCreate,
  postPrivateLobbyInviteRegenerate
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('invite regeneration invalidates the previous private-lobby invite and replaces it', async () => {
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

    const previousInvite = harness.context.lobby.services.lobbyRepository.findInviteCredential(
      createResponse.body.inviteCode
    );
    const replacementInvite = harness.context.lobby.services.lobbyRepository.findInviteCredential(
      response.body.inviteCode
    );

    assert.equal(response.status, 200);
    assert.equal(previousInvite.status, 'invalidated');
    assert.equal(replacementInvite.status, 'active');
    assert.equal(replacementInvite.lobbyId, createResponse.body.lobbyId);
  } finally {
    await harness.close();
  }
});
