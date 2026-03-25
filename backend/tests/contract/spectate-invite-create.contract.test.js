/* Purpose: Verify the UC-20 invite-create endpoint returns the documented spectate invite payload shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSpectateInvites } from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite create returns the documented invite payload shape', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const response = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.matchId, match.matchId);
    assert.equal(response.body.invites.length, 1);
    assert.equal(typeof response.body.invites[0].inviteId, 'string');
    assert.equal(response.body.invites[0].friendUserId, harness.onlineFriendAccount.accountId);
    assert.equal(response.body.invites[0].matchId, match.matchId);
    assert.equal(response.body.invites[0].senderUserId, harness.hostAccount.accountId);
    assert.equal(response.body.invites[0].status, 'delivered');
    assert.equal(response.body.invites[0].deliveryStatus, 'delivered');
    assert.ok(['in_app', 'mixed', 'push'].includes(response.body.invites[0].deliveryChannel));
    assert.equal(typeof response.body.invites[0].expiresAt, 'string');
  } finally {
    await harness.close();
  }
});
