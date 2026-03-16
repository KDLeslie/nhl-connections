/* Purpose: Verify the UC-19 invite realtime publisher emits the documented lifecycle event payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postLobbyInviteAccept,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';
import { createLobbyInviteStreamId } from '../../src/services/realtime/lobbyInviteEvents.js';

test('lobby invite realtime publisher emits sent, delivered, and accepted payloads', async () => {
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

    const acceptResponse = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(acceptResponse.status, 200);

    const senderStreamId = createLobbyInviteStreamId({
      accountId: harness.hostAccount.accountId
    });
    const friendStreamId = createLobbyInviteStreamId({
      accountId: harness.onlineFriendAccount.accountId
    });
    const senderEvents =
      harness.context.lobby.realtime.lobbyInviteEventsPublisher.listPublishedEvents(senderStreamId);
    const friendEvents =
      harness.context.lobby.realtime.lobbyInviteEventsPublisher.listPublishedEvents(friendStreamId);

    assert.equal(senderEvents[0].eventType, 'lobby_invite.sent');
    assert.equal(senderEvents[0].payload.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.deepEqual(senderEvents[0].payload.deliveryChannels, ['in_app', 'push']);
    assert.equal(friendEvents[1].eventType, 'lobby_invite.delivered');
    assert.equal(friendEvents[1].payload.friendId, harness.onlineFriendAccount.accountId);
    assert.equal(senderEvents.at(-1).eventType, 'lobby_invite.accepted');
    assert.equal(senderEvents.at(-1).payload.lobbyId, lobby.lobbyId);
    assert.equal(typeof senderEvents.at(-1).payload.reservationExpiresAt, 'string');
  } finally {
    await harness.close();
  }
});

test('lobby invite realtime publisher emits join_failed payloads for retryable realtime failures', async () => {
  const harness = await createLobbyInviteHarness({
    testControls: {
      lobbyInviteRealtimeFailuresRemaining: 1
    }
  });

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

    const acceptResponse = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(acceptResponse.status, 503);
    const friendStreamId = createLobbyInviteStreamId({
      accountId: harness.onlineFriendAccount.accountId
    });
    const friendEvents =
      harness.context.lobby.realtime.lobbyInviteEventsPublisher.listPublishedEvents(friendStreamId);
    const joinFailedEvent = friendEvents.find((event) => event.eventType === 'lobby_invite.join_failed');

    assert.equal(joinFailedEvent.payload.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(joinFailedEvent.payload.reason, 'REALTIME_CONNECT_FAILED');
    assert.equal(joinFailedEvent.payload.retryable, true);
  } finally {
    await harness.close();
  }
});
