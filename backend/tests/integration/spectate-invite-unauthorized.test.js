/* Purpose: Verify UC-20 invite routes reject unauthenticated and unauthorized callers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSpectateInvites } from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite creation requires an active registered session', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const response = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      }
    );

    assert.equal(response.status, 401);
  } finally {
    await harness.close();
  }
});

test('spectate invite creation is forbidden for non-participants in the match', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const response = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.intruderHeaders
    );

    assert.equal(response.status, 403);
    assert.equal(response.body.errorCode, 'FORBIDDEN');
  } finally {
    await harness.close();
  }
});
