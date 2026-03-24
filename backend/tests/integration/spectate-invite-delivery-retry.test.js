/* Purpose: Verify UC-20 delivery failures remain retry-safe and avoid duplicate invite records. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSpectateInvites } from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('delivery failures surface retryable errors and reuse the same invite record on retry', async () => {
  const harness = await createSpectateInviteHarness({
    testControls: {
      spectateInviteDeliveryFailuresRemaining: 1
    }
  });

  try {
    const match = harness.createMatch();
    const failedResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(failedResponse.status, 503);
    assert.equal(failedResponse.body.errorCode, 'DELIVERY_FAILED');
    assert.equal(failedResponse.body.retryable, true);

    const failedInvite =
      harness.context.spectate.repositories.spectateInviteRepository.listMatchInvites(match.matchId)[0];
    assert.equal(failedInvite.status, 'failed');

    const retriedResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(retriedResponse.status, 200);
    assert.equal(retriedResponse.body.invites[0].status, 'delivered');
    assert.equal(retriedResponse.body.invites[0].inviteId, failedInvite.inviteId);
    assert.equal(
      harness.context.spectate.repositories.spectateInviteRepository.listMatchInvites(match.matchId).length,
      1
    );
  } finally {
    await harness.close();
  }
});
