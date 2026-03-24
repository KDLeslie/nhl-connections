/* Purpose: Verify UC-20 realtime spectator join failures are retryable without creating duplicate invite records. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('realtime spectator join failures can be retried with the same invite', async () => {
  const harness = await createSpectateInviteHarness({
    testControls: {
      spectateInviteRealtimeFailuresRemaining: 1
    }
  });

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

    const failedAccept = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const retriedAccept = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(failedAccept.status, 409);
    assert.equal(failedAccept.body.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(failedAccept.body.retryable, true);
    assert.equal(retriedAccept.status, 200);
    assert.equal(retriedAccept.body.status, 'accepted');
    assert.equal(
      harness.context.spectate.repositories.spectateInviteRepository
        .listActiveSpectatorSessions(match.matchId).length,
      1
    );
  } finally {
    await harness.close();
  }
});
