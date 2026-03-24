/* Purpose: Verify UC-20 spectator capacity checks reject additional spectators once the match cap is reached. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('spectate invite acceptance is rejected when spectator capacity is already full', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch({
      maxSpectators: 1
    });
    harness.seedActiveSpectator({
      matchId: match.matchId,
      spectatorUserId: 'account-existing-spectator',
      synchronizedState: {
        matchId: match.matchId
      }
    });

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

    assert.equal(acceptResponse.status, 409);
    assert.equal(acceptResponse.body.errorCode, 'CAPACITY_REACHED');
    assert.equal(
      harness.context.spectate.repositories.spectateInviteRepository
        .listActiveSpectatorSessions(match.matchId).length,
      1
    );
  } finally {
    await harness.close();
  }
});
