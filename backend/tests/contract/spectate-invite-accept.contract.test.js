/* Purpose: Verify the UC-20 invite-accept endpoint returns the documented spectator join payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite accept returns the documented spectator join payload shape', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const inviteResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    const response = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(response.body.matchId, match.matchId);
    assert.equal(response.body.spectatorUserId, harness.onlineFriendAccount.accountId);
    assert.equal(response.body.status, 'accepted');
    assert.equal(response.body.connected, true);
  } finally {
    await harness.close();
  }
});
