/* Purpose: Verify the UC-19 invite-accept endpoint returns the documented reservation and join payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postLobbyInviteAccept,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('lobby invite accept returns the documented join payload shape', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby();
    const inviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    const response = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.inviteCode, lobby.inviteCode);
    assert.equal(response.body.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(response.body.inviteLink, lobby.inviteLink);
    assert.equal(response.body.lobbyId, lobby.lobbyId);
    assert.equal(response.body.joinStatus, 'joined');
    assert.equal(typeof response.body.reservationExpiresAt, 'string');
  } finally {
    await harness.close();
  }
});
