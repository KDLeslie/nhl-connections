/* Purpose: Verify UC-19 invite create and accept flows stay within the documented SLA thresholds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { LOBBY_INVITE_CONFIG } from '../../src/config/lobbyInviteConfig.js';
import {
  postLobbyInviteAccept,
  postLobbyInvites
} from '../helpers/http.js';
import { createLobbyInviteHarness } from '../helpers/lobby-invite-harness.js';

test('lobby invite create and accept complete within the documented UC-19 thresholds', async () => {
  const harness = await createLobbyInviteHarness();

  try {
    const lobby = await harness.createLobby();

    const inviteStartedAt = performance.now();
    const inviteResponse = await postLobbyInvites(
      harness.server.baseUrl,
      lobby.lobbyId,
      {
        friendIds: [harness.onlineFriendAccount.accountId]
      },
      harness.hostHeaders
    );
    const inviteElapsed = performance.now() - inviteStartedAt;

    const acceptStartedAt = performance.now();
    const acceptResponse = await postLobbyInviteAccept(
      harness.server.baseUrl,
      lobby.lobbyId,
      inviteResponse.body.invites[0].inviteId,
      harness.onlineFriendHeaders
    );
    const acceptElapsed = performance.now() - acceptStartedAt;

    assert.equal(inviteResponse.status, 201);
    assert.equal(acceptResponse.status, 200);
    assert.ok(inviteElapsed < LOBBY_INVITE_CONFIG.deliveryTimeoutMilliseconds);
    assert.ok(acceptElapsed < LOBBY_INVITE_CONFIG.acceptanceTimeoutMilliseconds);
  } finally {
    await harness.close();
  }
});
