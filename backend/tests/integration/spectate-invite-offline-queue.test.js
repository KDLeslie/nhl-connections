/* Purpose: Verify UC-20 offline invite queueing, delivery on login, and expiry behavior for queued spectate invites. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postSpectateInvites } from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('offline spectate invites queue until the friend logs in and the queue worker delivers them', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const inviteResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.offlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(inviteResponse.status, 200);
    assert.equal(inviteResponse.body.invites[0].status, 'queued');
    assert.equal(inviteResponse.body.invites[0].deliveryStatus, 'queued');

    await harness.activateOfflineFriend();
    const deliveredInvites =
      harness.context.spectate.services.spectateInviteQueueWorker.deliverQueuedInvites({
        friendUserId: harness.offlineFriendAccount.accountId
      });

    assert.equal(deliveredInvites.length, 1);
    assert.equal(deliveredInvites[0].status, 'delivered');
    const notifications = harness.context.spectate.notifications.spectateInviteNotifier
      .listNotifications(harness.offlineFriendAccount.accountId);
    assert.equal(notifications[0].status, 'queued');
    assert.equal(notifications[1].status, 'delivered');
  } finally {
    await harness.close();
  }
});

test('queued spectate invites expire cleanly before the offline friend reconnects', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const inviteResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.offlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    harness.clock.advanceByMilliseconds(25 * 60 * 60 * 1000);
    await harness.activateOfflineFriend();
    const deliveredInvites =
      harness.context.spectate.services.spectateInviteQueueWorker.deliverQueuedInvites({
        friendUserId: harness.offlineFriendAccount.accountId
      });

    assert.deepEqual(deliveredInvites, []);
    const expiredInvite = harness.context.spectate.repositories.spectateInviteRepository
      .getInvite(inviteResponse.body.invites[0].inviteId);
    assert.equal(expiredInvite.status, 'expired');
  } finally {
    await harness.close();
  }
});
