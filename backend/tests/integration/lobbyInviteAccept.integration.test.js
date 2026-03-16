/* Purpose: Verify UC-19 invite acceptance handles success, capacity, late-join, and realtime retry behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postLobbyInviteAccept,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('accepted invites add the friend to the lobby and remain idempotent on repeat acceptance', async () => {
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

    const firstAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const secondAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const activeParticipants = harness.context.lobby.services.lobbyRepository
      .getLobby(lobby.lobbyId)
      .participants.filter((participant) => !participant.removedAt);

    assert.equal(firstAccept.status, 200);
    assert.equal(secondAccept.status, 200);
    assert.equal(firstAccept.body.joinStatus, 'joined');
    assert.equal(secondAccept.body.joinStatus, 'joined');
    assert.equal(activeParticipants.length, 2);
  } finally {
    await harness.close();
  }
});

test('invite acceptance is rejected when the lobby is already full', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby({
      additionalParticipants: [
        harness.seedLobbyParticipant({
          accountId: harness.teammateAccount.accountId,
          playerLabel: harness.teammateAccount.username
        })
      ],
      settings: {
        matchTimerMinutes: 15,
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        turnTimerSeconds: 45
      }
    });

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

    assert.equal(acceptResponse.status, 409);
    assert.equal(acceptResponse.body.errorCode, 'LOBBY_FULL');
    assert.equal(
      harness.context.lobby.services.lobbyRepository
        .getLobby(lobby.lobbyId)
        .participants.filter((participant) => !participant.removedAt).length,
      2
    );
  } finally {
    await harness.close();
  }
});

test('invite acceptance enforces late-join denial until the lobby policy explicitly allows it', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby({
      allowLateJoin: false,
      matchStartedAt: '2026-03-15T18:05:00.000Z'
    });
    const inviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    const deniedAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(deniedAccept.status, 409);
    assert.equal(deniedAccept.body.errorCode, 'LATE_JOIN_DENIED');

    harness.context.lobby.services.lobbyRepository.updateLobby(lobby.lobbyId, (currentLobby) => ({
      ...currentLobby,
      allowLateJoin: true
    }));

    const allowedAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(allowedAccept.status, 200);
    assert.equal(allowedAccept.body.joinStatus, 'joined');
  } finally {
    await harness.close();
  }
});

test('realtime join failures preserve the reservation window so the invitee can retry successfully', async () => {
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

    const failedAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const retriedAccept = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );

    assert.equal(failedAccept.status, 503);
    assert.equal(failedAccept.body.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(retriedAccept.status, 200);
    assert.equal(retriedAccept.body.joinStatus, 'joined');
    assert.equal(
      harness.context.lobby.services.lobbyRepository
        .getLobby(lobby.lobbyId)
        .participants.filter((participant) => !participant.removedAt).length,
      2
    );
  } finally {
    await harness.close();
  }
});
