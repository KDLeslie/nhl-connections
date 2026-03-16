/* Purpose: Verify the UC-19 invite-create endpoint returns the documented invite status payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postLobbyInvites } from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('lobby invite create returns the documented invite payload shape', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby();
    const response = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(response.status, 201);
    assert.equal(response.body.lobbyId, lobby.lobbyId);
    assert.equal(response.body.invites.length, 1);
    assert.equal(typeof response.body.invites[0].inviteId, 'string');
    assert.equal(response.body.invites[0].friendId, harness.onlineFriendAccount.accountId);
    assert.equal(response.body.invites[0].status, 'delivered');
    assert.equal(typeof response.body.invites[0].expiresAt, 'string');
    assert.ok(['in_app', 'push'].includes(response.body.invites[0].deliveryChannel));
  } finally {
    await harness.close();
  }
});
