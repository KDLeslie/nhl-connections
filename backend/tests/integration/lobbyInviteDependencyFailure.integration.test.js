/* Purpose: Verify UC-19 dependency failures return retryable errors and recover cleanly on retry. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getLobbyInviteFriends,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('friend presence dependency failures surface as retryable errors and succeed on retry', async () => {
  const harness = await createLobbyInviteHarness({
    testControls: {
      lobbyInvitePresenceFailuresRemaining: 1
    }
  });

  try {
    const lobby = await harness.createLobby();
    const failedResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(failedResponse.status, 503);
    assert.equal(failedResponse.body.errorCode, 'DELIVERY_FAILED');
    assert.equal(failedResponse.body.retryable, true);

    const retriedResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );

    assert.equal(retriedResponse.status, 201);
    assert.equal(retriedResponse.body.invites.length, 1);
    assert.equal(
      harness.context.lobby.services.lobbyRepository.listLobbyInvites(lobby.lobbyId).length,
      1
    );
  } finally {
    await harness.close();
  }
});

test('friend list dependency failures surface a retryable error and recover cleanly', async () => {
  const harness = await createLobbyInviteHarness({
    testControls: {
      lobbyInvitePresenceFailuresRemaining: 1
    }
  });

  try {
    const lobby = await harness.createLobby();
    const failedResponse = await getLobbyInviteFriends(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );

    assert.equal(failedResponse.status, 503);
    assert.equal(failedResponse.body.errorCode, 'DELIVERY_FAILED');
    assert.equal(failedResponse.body.retryable, true);

    const retriedResponse = await getLobbyInviteFriends(
      harness.server.baseUrl,
      lobby.lobbyId,
      harness.hostHeaders
    );

    assert.equal(retriedResponse.status, 200);
    assert.ok(Array.isArray(retriedResponse.body.friends));
    assert.ok(retriedResponse.body.friends.length >= 2);
  } finally {
    await harness.close();
  }
});
