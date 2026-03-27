/* Purpose: Verify UC-20 online invite delivery, spectator join, restricted state sync, and input blocking end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSpectateInviteFriends,
  postMatchSubmission,
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';

test('active participants can invite online friends to spectate, and accepted spectators are input blocked', async () => {
  const harness = await createSpectateInviteHarness();

  try {
    const match = harness.createMatch();
    const friendsResponse = await getSpectateInviteFriends(
      harness.server.baseUrl,
      match.matchId,
      harness.hostHeaders
    );

    assert.equal(friendsResponse.status, 200);
    const friendById = new Map(
      friendsResponse.body.friends.map((friend) => [friend.userId, friend])
    );
    assert.equal(friendById.get(harness.onlineFriendAccount.accountId).isOnline, true);
    assert.equal(friendById.get(harness.offlineFriendAccount.accountId).isOnline, false);
    assert.equal(friendById.get(harness.onlineFriendAccount.accountId).inviteState, 'available');

    const inviteResponse = await postSpectateInvites(
      harness.server.baseUrl,
      match.matchId,
      {
        friendUserIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(inviteResponse.status, 200);
    assert.equal(inviteResponse.body.invites[0].status, 'delivered');
    assert.equal(
      harness.context.spectate.notifications.spectateInviteNotifier.listNotifications(
        harness.onlineFriendAccount.accountId
      ).length,
      1
    );

    const acceptResponse = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(acceptResponse.status, 200);
    assert.equal(
      harness.context.spectate.repositories.spectateInviteRepository
        .listActiveSpectatorSessions(match.matchId).length,
      1
    );
    const spectatorSession = harness.context.spectate.repositories.spectateInviteRepository
      .listActiveSpectatorSessions(match.matchId)[0];
    assert.equal(spectatorSession.synchronizedState.matchId, match.matchId);
    assert.equal(spectatorSession.synchronizedState.turnId, 'turn-1');
    assert.equal('submissions' in spectatorSession.synchronizedState, false);

    const blockedSubmission = await postMatchSubmission(
      harness.server.baseUrl,
      match.matchId,
      {
        submissionId: 'submission-spectator-blocked',
        submittedPlayerText: 'Connor McDavid',
        turnId: 'turn-1'
      },
      harness.onlineFriendHeaders
    );

    assert.equal(blockedSubmission.status, 403);
    assert.equal(blockedSubmission.body.errorCode, 'match_submission_forbidden');
    assert.equal(typeof blockedSubmission.body.message, 'string');
    assert.equal(blockedSubmission.body.message.length > 0, true);
  } finally {
    await harness.close();
  }
});
