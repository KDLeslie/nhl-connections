/* Purpose: Verify private-lobby participants can configure UC-12 powerups before start with starter defaults and lock-at-start behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPrematchPowerupSelection,
  postPrivateLobbyConnect,
  postPrivateLobbyCreate,
  postPrivateLobbyJoin,
  postPrivateLobbyStartMatch,
  putPrematchPowerupLoadout
} from '../helpers/http.js';
import { createPrivateLobbyHarness } from '../helpers/private-lobby-harness.js';

test('private-lobby pre-match powerup setup is available in-lobby and seeds starter defaults for slow players', async () => {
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
    assert.equal(createResponse.status, 201);

    const lobbyId = createResponse.body.lobbyId;
    const hostSelection = await getPrematchPowerupSelection(
      harness.server.baseUrl,
      lobbyId,
      {
        ...harness.hostHeaders,
        'x-match-participant-id': createResponse.body.hostParticipantId
      }
    );
    assert.equal(hostSelection.status, 200);
    assert.equal(hostSelection.body.setupWindowState, 'open');
    assert.equal(hostSelection.body.currentConfirmedLoadout.selectionCount >= 1, true);

    const guestSessionId = 'guest-private-prematch-default';
    harness.context.models.guestSessionModel.create({
      createdAt: harness.clock.now().toISOString(),
      guestSessionId,
      modeAccess: ['private_lobby'],
      preferredMode: 'private_lobby',
      role: 'guest_user'
    });

    const joinResponse = await postPrivateLobbyJoin(
      harness.server.baseUrl,
      {
        inviteCode: createResponse.body.inviteCode
      },
      {
        'x-guest-session-id': guestSessionId,
        'x-player-role': 'guest_user'
      }
    );
    assert.equal(joinResponse.status, 200);

    const guestSelection = await getPrematchPowerupSelection(
      harness.server.baseUrl,
      lobbyId,
      {
        'x-guest-session-id': guestSessionId,
        'x-match-participant-id': joinResponse.body.participantId,
        'x-player-role': 'guest_user'
      }
    );
    assert.equal(guestSelection.status, 200);
    assert.equal(guestSelection.body.setupWindowState, 'open');
    assert.equal(guestSelection.body.currentConfirmedLoadout.selectionCount >= 1, true);

    await postPrivateLobbyConnect(harness.server.baseUrl, lobbyId, harness.hostHeaders);
    const startResponse = await postPrivateLobbyStartMatch(
      harness.server.baseUrl,
      lobbyId,
      harness.hostHeaders
    );
    assert.equal(startResponse.status, 200);

    const lockedAfterStart = await putPrematchPowerupLoadout(
      harness.server.baseUrl,
      lobbyId,
      {
        selectedPowerupIds: []
      },
      {
        ...harness.hostHeaders,
        'x-match-participant-id': createResponse.body.hostParticipantId
      }
    );
    assert.equal(lockedAfterStart.status, 409);
    assert.equal(lockedAfterStart.body.saveStatus, 'setup_window_locked');
    assert.equal(lockedAfterStart.body.currentConfirmedLoadout.selectionCount >= 1, true);
  } finally {
    await harness.close();
  }
});
