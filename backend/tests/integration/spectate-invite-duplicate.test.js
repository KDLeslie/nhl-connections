/* Purpose: Verify UC-20 prevents duplicate active invites and re-invites of already spectating friends. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('duplicate active spectate invites are rejected deterministically', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const firstResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );
    const duplicateResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(firstResponse.status, 200);
    assert.equal(duplicateResponse.status, 409);
    assert.equal(duplicateResponse.body.errorCode, 'ALREADY_INVITED');
  } finally {
    await harness.close();
  }
});

test('friends who are already spectating cannot be invited again', async () => {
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

    const acceptResponse = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const repeatedInvite = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(acceptResponse.status, 200);
    assert.equal(repeatedInvite.status, 409);
    assert.equal(repeatedInvite.body.errorCode, 'ALREADY_SPECTATING');
  } finally {
    await harness.close();
  }
});
