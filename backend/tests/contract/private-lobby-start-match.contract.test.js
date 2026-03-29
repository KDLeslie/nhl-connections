/* Purpose: Verify private-lobby start-match responses expose the documented active-match payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin,
  postPrivateLobbyStartMatch
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby start-match returns a started lobby payload for the host', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4
        }
      },
      harness.hostHeaders
    );
    const lobbyId = createResponse.body.lobbyId;

    const guestSessionId = 'guest-start-match';
    harness.context.models.guestSessionModel.create({
      createdAt: harness.clock.now().toISOString(),
      guestSessionId,
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby',
      role: 'guest_user'
    });
    await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    await postPrivateLobbyConnect(harness.server.baseUrl, lobbyId, harness.hostHeaders);

    const response = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.lobbyId, lobbyId);
    assert.equal(response.body.status, 'active');
    assert.equal(typeof response.body.matchStartedAt, 'string');
    assert.equal(response.body.participants.length, 2);
    assert.equal(response.body.settings.maxPlayers, 4);
    assert.equal(response.body.settings.turnTimerSeconds, 45);
    assert.equal(response.body.settings.powerupSlotsPerPlayer, 2);
  } finally {
    await harness.close();
  }
});
