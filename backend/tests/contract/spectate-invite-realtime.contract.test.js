/* Purpose: Verify the UC-20 realtime publisher emits the documented spectate invite lifecycle payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postSpectateInviteAccept,
  postSpectateInvites
} from '../helpers/http.js';
import { createSpectateInviteHarness } from '../helpers/spectate-invite-harness.js';
import { createSpectateInviteStreamId } from '../../src/realtime/spectateInviteEvents.js';

test('spectate invite realtime publisher emits sent and accepted payloads', async () => {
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

    assert.equal(acceptResponse.status, 200);

    const streamId = createSpectateInviteStreamId({
      matchId: match.matchId
    });
    const events =
      harness.context.spectate.realtime.spectateInviteEventsPublisher.listPublishedEvents(streamId);

    assert.equal(events[0].eventType, 'spectate_invite.sent');
    assert.equal(events[0].payload.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(events[0].payload.deliveryStatus, 'delivered');
    assert.equal(events.at(-1).eventType, 'spectate_invite.accepted');
    assert.equal(events.at(-1).payload.spectatorUserId, harness.onlineFriendAccount.accountId);
    assert.equal(events.at(-1).payload.connected, true);
  } finally {
    await harness.close();
  }
});

test('spectate invite realtime publisher emits join_failed payloads for retryable realtime failures', async () => {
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

    const acceptResponse = await postSpectateInviteAccept(
      harness.server.baseUrl,
      match.matchId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(acceptResponse.status, 409);

    const streamId = createSpectateInviteStreamId({
      matchId: match.matchId
    });
    const events =
      harness.context.spectate.realtime.spectateInviteEventsPublisher.listPublishedEvents(streamId);
    const joinFailedEvent = events.find((event) => event.eventType === 'spectate_invite.join_failed');

    assert.equal(joinFailedEvent.payload.inviteId, inviteResponse.body.invites[0].inviteId);
    assert.equal(joinFailedEvent.payload.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(joinFailedEvent.payload.spectatorUserId, harness.onlineFriendAccount.accountId);
  } finally {
    await harness.close();
  }
});
