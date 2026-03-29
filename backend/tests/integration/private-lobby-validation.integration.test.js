/* Purpose: Verify invalid UC-17 lobby settings are rejected without leaving partial lobby state behind. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPrivateLobbyCreate } from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby creation rejects invalid setting bounds', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const invalidMaxPlayers = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 5
        }
      },
      harness.hostHeaders
    );
    const invalidTurnTimer = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 2,
          turnTimerSeconds: 10
        }
      },
      harness.hostHeaders
    );
    const invalidPowerupSlots = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 21,
          turnTimerSeconds: 45
        }
      },
      harness.hostHeaders
    );

    assert.equal(invalidMaxPlayers.status, 400);
    assert.equal(invalidMaxPlayers.body.errorCode, 'INVALID_SETTINGS');
    assert.equal(invalidTurnTimer.status, 400);
    assert.equal(invalidPowerupSlots.status, 400);
    assert.equal(harness.context.lobby.services.lobbyRepository.countLobbies(), 0);
  } finally {
    await harness.close();
  }
});
