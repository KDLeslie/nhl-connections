/* Purpose: Verify UC-19 friend listing, invite delivery/queueing, and retry-without-duplicates flows end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getReceivedLobbyInvites,
  getLobbyInviteFriends,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('hosts can list friends with presence and send online/offline invites with deterministic statuses', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby();
    const friendListResponse = await getLobbyInviteFriends(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );

    assert.equal(friendListResponse.status, 200);
    const friendById = new Map(
      friendListResponse.body.friends.map((friend) => [friend.playerId, friend])
    );
    assert.equal(friendById.get(harness.onlineFriendAccount.accountId).onlineStatus, 'online');
    assert.equal(friendById.get(harness.offlineFriendAccount.accountId).onlineStatus, 'offline');
    assert.equal(friendById.get(harness.onlineFriendAccount.accountId).inviteState, 'available');

    const inviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [
          harness.onlineFriendAccount.accountId,
          harness.offlineFriendAccount.accountId
        ]
      },
      harness.hostHeaders
    );

    assert.equal(inviteResponse.status, 201);
    assert.equal(inviteResponse.body.invites.length, 2);
    assert.equal(inviteResponse.body.invites[0].status, 'delivered');
    assert.equal(inviteResponse.body.invites[1].status, 'pending');

    const refreshedFriendListResponse = await getLobbyInviteFriends(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );
    const refreshedFriendById = new Map(
      refreshedFriendListResponse.body.friends.map((friend) => [friend.playerId, friend])
    );

    assert.equal(
      refreshedFriendById.get(harness.onlineFriendAccount.accountId).activeInviteStatus,
      'delivered'
    );
    assert.equal(
      refreshedFriendById.get(harness.offlineFriendAccount.accountId).activeInviteStatus,
      'pending'
    );
    assert.equal(
      refreshedFriendById.get(harness.onlineFriendAccount.accountId).inviteState,
      'already_invited'
    );
  } finally {
    await harness.close();
  }
});

test('delivery failures are retryable without creating duplicate invite records', async () => {
  const harness = await createLobbyInviteHarness({
    testControls: {
      lobbyInviteDeliveryFailuresRemaining: 1
    }
  });

  try {
    const lobby = await harness.createLobby();
    const failedInviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(failedInviteResponse.status, 201);
    assert.equal(failedInviteResponse.body.invites[0].status, 'failed');

    const retriedInviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(retriedInviteResponse.status, 201);
    assert.equal(retriedInviteResponse.body.invites[0].status, 'delivered');
    assert.equal(
      retriedInviteResponse.body.invites[0].inviteId,
      failedInviteResponse.body.invites[0].inviteId
    );

    const invites = harness.context.lobby.services.lobbyRepository.listLobbyInvites(lobby.lobbyId);
    assert.equal(invites.length, 1);
    assert.equal(invites[0].deliveries.length, 4);
  } finally {
    await harness.close();
  }
});

test('invited friends can read their actionable private-lobby invite inbox without refreshing lobby state manually', async () => {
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

    assert.equal(inviteResponse.status, 201);

    const inboxResponse = await getReceivedLobbyInvites(
      harness.server.baseUrl,
      harness.onlineFriendHeaders
    );

    assert.equal(inboxResponse.status, 200);
    assert.equal(inboxResponse.body.invites.length, 1);
    assert.equal(inboxResponse.body.invites[0].inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(inboxResponse.body.invites[0].inviteCode, lobby.inviteCode);
    assert.equal(inboxResponse.body.invites[0].lobbyId, lobby.lobbyId);
    assert.equal(inboxResponse.body.invites[0].status, 'delivered');
  } finally {
    await harness.close();
  }
});
