/* Purpose: Verify private-lobby pre-match powerup loadout contract behavior for duplicates, limits, and lock state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { seedGuestSession } from '../helpers/auth-fixtures.js';
import {
  getPrivateLobbyPowerupLoadout,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin,
  postPrivateLobbyStartMatch,
  putPrivateLobbyPowerupLoadout
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby loadout allows duplicate powerups, enforces slot limit, and locks after match start', async () => {
  const harness = await createPrivateLobbyHarness();

  try {
    const guestSession = seedGuestSession(harness.context, {
      guestSessionId: 'guest-loadout-contract',
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby'
    });
    const createResponse = await postPrivateLobbyCreate(
      harness.server.baseUrl,
      {
        settings: {
          maxPlayers: 4,
          powerupSlotsPerPlayer: 3,
          turnTimerSeconds: 45
        }
      },
      harness.hostHeaders
    );

    const initialState = await getPrivateLobbyPowerupLoadout(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    assert.equal(initialState.status, 200);
    assert.equal(initialState.body.selectionLimit, 3);
    assert.equal(initialState.body.selectedPowerupIds.length, 0);
    assert.equal(initialState.body.setupWindowState, 'open');
    assert.equal(initialState.body.powerupOptions.length, 5);

    const saved = await putPrivateLobbyPowerupLoadout(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      {
        selectedPowerupIds: ['block', 'block', 'skip']
      },
      harness.hostHeaders
    );
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.selectedPowerupIds, ['block', 'block', 'skip']);
    assert.equal(saved.body.saveStatus, 'confirmed');

    const rejected = await putPrivateLobbyPowerupLoadout(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      {
        selectedPowerupIds: ['block', 'block', 'skip', 'add_time']
      },
      harness.hostHeaders
    );
    assert.equal(rejected.status, 400);
    assert.equal(rejected.body.errorCode, 'INVALID_SETTINGS');

    await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSession.guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    await postPrivateLobbyConnect(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );
    await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      harness.hostHeaders
    );

    const locked = await putPrivateLobbyPowerupLoadout(
      harness.server.baseUrl,
      createResponse.body.lobbyId,
      {
        selectedPowerupIds: ['skip']
      },
      harness.hostHeaders
    );
    assert.equal(locked.status, 409);
    assert.equal(locked.body.errorCode, 'LOBBY_NOT_READY');
  } finally {
    await harness.close();
  }
});
